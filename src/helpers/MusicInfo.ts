import { decode, encode } from 'base-64'
import * as FileSystem from 'expo-file-system'

import Buffer from './Buffer'

const BUFFER_SIZE = 1024 * 1024

const EMPTY = ''
const ID3_TOKEN = 'ID3'
const TITLE_TOKEN = 'TIT2'
const ARTIST_TOKEN = 'TPE1'
const ALBUM_TOKEN = 'TALB'
const GENRE_TOKEN = 'TCON'
const PICTURE_TOKEN = 'APIC'

export type MusicInfoOptions = {
	title?: boolean
	artist?: boolean
	album?: boolean
	genre?: boolean
	picture?: boolean
}

export type MusicInfoResponse = {
	title?: string
	artist?: string
	album?: string
	genre?: string
	picture?: Picture
}

export type Picture = {
	description: string
	pictureData: string
}

class MusicInfo {
	static async getMusicInfoAsync(
		fileUri: string,
		options?: MusicInfoOptions,
	): Promise<MusicInfoResponse | null> {
		const loader = new MusicInfoLoader(fileUri, options)
		const result = await loader.loadInfo()
		return result
	}

	/// Use to get information of multiple audios.
	static async getMusicInfoList(
		fileUris: Array<string>,
		options?: MusicInfoOptions,
	): Promise<Map<string, MusicInfoResponse | null>> {
		let res: Map<string, MusicInfoResponse | null> = new Map<string, MusicInfoResponse | null>()

		for (let index = 0; index < fileUris.length; index++) {
			const element = fileUris[index]
			// console.log(`getting data for : ${element}`)
			const singleSongInfo = await this.getMusicInfoAsync(element, options)

			res.set(element, singleSongInfo)
		}

		return res
	}
}

class MusicInfoLoader {
	private fileUri: string
	private expectedFramesNumber: number
	private options: Required<MusicInfoOptions>
	private buffer: Buffer
	private filePosition: number
	private dataSize: number
	private frames: Record<string, any>
	private version: number
	private finished: boolean

	constructor(fileUri: string, options?: MusicInfoOptions) {
		this.fileUri = fileUri
		this.expectedFramesNumber = 0

		this.options = {
			title: options?.title ?? true,
			artist: options?.artist ?? true,
			album: options?.album ?? true,
			genre: options?.genre ?? false,
			picture: options?.picture ?? false,
		}

		if (this.options.title) this.expectedFramesNumber++
		if (this.options.artist) this.expectedFramesNumber++
		if (this.options.album) this.expectedFramesNumber++
		if (this.options.genre) this.expectedFramesNumber++
		if (this.options.picture) this.expectedFramesNumber++

		this.buffer = new Buffer()
		this.filePosition = 0
		this.dataSize = 0
		this.frames = {}
		this.version = 0
		this.finished = false
	}

	private async loadFileToBuffer(): Promise<void> {
		const data = await FileSystem.readAsStringAsync(this.fileUri, {
			encoding: FileSystem.EncodingType.Base64,
			position: this.filePosition,
			length: BUFFER_SIZE,
		})
		this.buffer.setData(Uint8Array.from(decode(data), (c) => c.charCodeAt(0)))
		this.filePosition += BUFFER_SIZE
	}

	async loadInfo(): Promise<MusicInfoResponse | null> {
		const info: FileSystem.FileInfo = await FileSystem.getInfoAsync(this.fileUri)
		this.dataSize = info.exists === true ? (info.size ?? 0) : 0
		try {
			await this.process()

			const result: MusicInfoResponse = {}
			if (this.options.title && this.frames[TITLE_TOKEN]) result.title = this.frames[TITLE_TOKEN]
			if (this.options.artist && this.frames[ARTIST_TOKEN])
				result.artist = this.frames[ARTIST_TOKEN]
			if (this.options.album && this.frames[ALBUM_TOKEN]) result.album = this.frames[ALBUM_TOKEN]
			if (this.options.genre && this.frames[GENRE_TOKEN]) result.genre = this.frames[GENRE_TOKEN]
			if (this.options.picture && this.frames[PICTURE_TOKEN])
				result.picture = this.frames[PICTURE_TOKEN]
			return result
		} catch (e) {
			if (e instanceof InvalidFileException) return null
			else throw e
		}
	}

	private async process(): Promise<void> {
		await this.processHeader()
		while (!this.finished) {
			await this.processFrame()
		}
	}

	private async skip(length: number): Promise<void> {
		let remaining = length
		while (remaining > 0) {
			if (this.buffer.finished()) {
				if (this.filePosition >= this.dataSize) {
					this.finished = true
					break
				}
				this.filePosition += remaining
				await this.loadFileToBuffer()
				remaining = 0
			} else {
				remaining -= this.buffer.move(remaining)
			}
		}
	}

	private async read(length: number): Promise<number[]> {
		const chunk: number[] = []
		for (let i = 0; i < length; i++) {
			if (this.buffer.finished()) {
				if (this.filePosition >= this.dataSize) {
					this.finished = true
					break
				}
				await this.loadFileToBuffer()
			}
			chunk.push(this.buffer.getByte())
		}
		return chunk
	}

	private async readUntilEnd(): Promise<number[]> {
		let byte = 0
		const chunk: number[] = []
		do {
			if (this.buffer.finished()) {
				if (this.filePosition >= this.dataSize) {
					this.finished = true
					break
				}
				await this.loadFileToBuffer()
			}
			byte = this.buffer.getByte()
			chunk.push(byte)
		} while (byte !== 0)
		return chunk
	}

	// private async processHeader(): Promise<void> {
	// 	let chunk = await this.read(3)
	// 	const token = this.bytesToString(chunk)
	// 	if (token !== ID3_TOKEN) throw new InvalidFileException()

	// 	chunk = await this.read(2)
	// 	this.version = this.bytesToInt([chunk[0]])

	// 	await this.skip(1)

	// 	chunk = await this.read(4)
	// 	let size = 0
	// 	for (let i = 0; i < chunk.length; i++) {
	// 		size |= chunk[chunk.length - i - 1] << (i * 7)
	// 	}
	// 	this.dataSize = size
	// }

	private async processFrame(): Promise<void> {
		let chunk = await this.read(4)
		const frameID = this.bytesToString(chunk)

		if (frameID === EMPTY) {
			this.finished = true
		} else {
			chunk = await this.read(4)
			const frameSize = this.bytesToSize(chunk)

			await this.skip(2)

			switch (frameID) {
				case TITLE_TOKEN:
					this.options.title
						? await this.processTextFrame(frameID, frameSize)
						: await this.skip(frameSize)
					break
				case ARTIST_TOKEN:
					this.options.artist
						? await this.processTextFrame(frameID, frameSize)
						: await this.skip(frameSize)
					break
				case ALBUM_TOKEN:
					this.options.album
						? await this.processTextFrame(frameID, frameSize)
						: await this.skip(frameSize)
					break
				case GENRE_TOKEN:
					this.options.genre
						? await this.processTextFrame(frameID, frameSize)
						: await this.skip(frameSize)
					break
				case PICTURE_TOKEN:
					this.options.picture
						? await this.processPictureFrame(frameSize)
						: await this.skip(frameSize)
					break
				default:
					await this.skip(frameSize)
					break
			}

			if (Object.keys(this.frames).length === this.expectedFramesNumber) {
				this.finished = true
			}
		}
	}

	private async processTextFrame(frameID: string, frameSize: number): Promise<void> {
		await this.skip(1)
		const remaining = frameSize - 1
		const chunk = await this.read(remaining)
		this.frames[frameID] = this.bytesToString(chunk)
	}

	private async processPictureFrame(frameSize: number): Promise<void> {
		// console.log(`Processing APIC frame with size: ${frameSize}`)

		await this.skip(1)
		let remaining = frameSize - 1

		let chunk = await this.readUntilEnd()
		remaining -= chunk.length
		const mimeType = this.bytesToString(chunk)
		// console.log(`MIME type: ${mimeType}`)

		await this.skip(1)
		remaining -= 1

		chunk = await this.readUntilEnd()
		remaining -= chunk.length
		const description = this.bytesToString(chunk)
		// console.log(`Description: ${description}`)
		// console.log(`Remaining bytes for image data: ${remaining}`)

		if (remaining <= 0) {
			console.error('No bytes remaining for image data!')
			return
		}

		const pictureData = await this.read(remaining)
		// console.log(`Actually read ${pictureData.length} bytes of image data`)

		if (pictureData.length === 0) {
			console.error('No image data read!')
			return
		}

		const base64Data = this.bytesToBase64(pictureData)
		// console.log(`Generated base64 length: ${base64Data.length}`)

		this.frames[PICTURE_TOKEN] = {
			description,
			pictureData: `data:${mimeType};base64,${base64Data}`,
		}
	}

	private bytesToString(bytes: number[]): string {
		// Remove null bytes and convert to string
		return bytes
			.filter((b) => b !== 0) // Only filter null bytes, keep other characters
			.map((b) => String.fromCharCode(b))
			.join('')
			.trim()
	}

	private bytesToInt(bytes: number[]): number {
		let a = 0
		for (let i = 0; i < bytes.length; i++) {
			a |= bytes[bytes.length - i - 1] << (i * 8)
		}
		return a
	}

	private bytesToBase64(bytes: number[]): string {
		let s = ''
		for (let i = 0; i < bytes.length; i++) {
			s += String.fromCharCode(bytes[i])
		}
		return encode(s)
	}

	private bytesToIntBE(bytes: number[]): number {
		let n = 0
		for (let i = 0; i < bytes.length; i++) {
			n = (n << 8) | bytes[i] // Big-endian, no reversal
		}
		return n
	}

	private bytesToSynchsafe(bytes: number[]): number {
		let n = 0
		for (let i = 0; i < bytes.length; i++) {
			n = (n << 7) | (bytes[i] & 0x7f) // 7-bit synchsafe, no reversal
		}
		return n
	}

	private async processHeader(): Promise<void> {
		let chunk = await this.read(3)
		const token = this.bytesToString(chunk)
		if (token !== ID3_TOKEN) throw new InvalidFileException()

		chunk = await this.read(2)
		this.version = chunk[0] // Major version (3 or 4)

		await this.skip(1) // Skip flags

		chunk = await this.read(4)
		// Header size is ALWAYS synchsafe in both v2.3 and v2.4
		this.dataSize = this.bytesToSynchsafe(chunk)
	}

	private bytesToSize(bytes: number[]): number {
		if (this.version === 3) {
			return this.bytesToIntBE(bytes) // ID3 v2.3 uses big-endian
		} else {
			return this.bytesToSynchsafe(bytes) // ID3 v2.4 uses synchsafe
		}
	}

	// Remove the old bytesToInt method since it's incorrect
}

class InvalidFileException extends Error {
	constructor() {
		super('Invalid file format.')
		this.name = 'InvalidFileException'
	}
}

export default MusicInfo

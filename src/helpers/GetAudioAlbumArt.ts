import { encode } from 'base-64'
import * as FileSystem from 'expo-file-system'

interface AudioMetadata {
	albumArt?: string
	title?: string
	artist?: string
	album?: string
}

export const getAudioAlbumArtList = async (
	fileUris: Array<string>,
): Promise<Map<string, string | null>> => {
	const res = new Map<string, string | null>()
	for (let index = 0; index < fileUris.length; index++) {
		const element = fileUris[index]
		// console.log(`getting data for : ${element}`)
		const singleSongInfo = await getAudioAlbumArt(element)

		res.set(element, singleSongInfo)
	}
	return res
}

export const getAudioAlbumArt = async (audioFileUri: string): Promise<string | null> => {
	try {
		const fileInfo = await FileSystem.getInfoAsync(audioFileUri)

		if (!fileInfo.exists) {
			throw new Error('Audio file does not exist')
		}

		console.log(`Processing Image file for audio : ${audioFileUri}`)
		console.log(`File size: ${fileInfo.size} bytes`)

		// Try multiple approaches to read the file
		let headerData: Uint8Array | null = null

		// First try: Read first 2MB for better format detection
		headerData = await readFileChunk(audioFileUri, 0, Math.min(2 * 1024 * 1024, fileInfo.size || 0))

		if (!headerData) {
			console.log('Failed to read file chunk, trying alternative method...')
			// Fallback: Try reading smaller chunk
			headerData = await readFileChunk(audioFileUri, 0, Math.min(512 * 1024, fileInfo.size || 0))
		}

		if (!headerData) {
			console.error('Failed to read file data')
			return null
		}

		// Debug: Show first few bytes to help diagnose format issues
		debugFileHeader(headerData, audioFileUri)

		// Extract album art from the header chunk
		const albumArtData = extractAlbumArtFromChunk(headerData, audioFileUri)

		if (albumArtData) {
			console.log(`Successfully extracted album art from ${audioFileUri}`)
			return arrayBufferToBase64(albumArtData)
		}

		console.log(`No album art found in ${audioFileUri}`)
		return null
	} catch (error) {
		console.error('Error extracting album art:', error)
		return null
	}
}

// Debug helper to show first few bytes of file
const debugFileHeader = (data: Uint8Array, fileName: string) => {
	if (data.length < 16) return

	const firstBytes = Array.from(data.slice(0, 16))
		.map((b) => b.toString(16).padStart(2, '0'))
		.join(' ')

	console.log(`File: ${fileName}`)
	console.log(`First 16 bytes: ${firstBytes}`)
	console.log(`File size: ${data.length} bytes`)
}

// Read file in chunks using URI manipulation
const readFileChunk = async (
	uri: string,
	start: number,
	length: number,
): Promise<Uint8Array | null> => {
	try {
		console.log(`Reading file chunk: start=${start}, length=${length}`)

		// For smaller chunks, we can safely use readAsStringAsync
		if (length <= 2 * 1024 * 1024) {
			// 2MB limit
			const base64Data = await FileSystem.readAsStringAsync(uri, {
				encoding: FileSystem.EncodingType.Base64,
				position: start,
				length: length,
			})

			if (!base64Data || base64Data.length === 0) {
				console.error('Read empty data from file')
				return null
			}

			console.log(`Successfully read ${base64Data.length} base64 characters`)
			return base64ToUint8Array(base64Data)
		}

		console.error('File chunk too large for reading')
		return null
	} catch (error) {
		console.error('Error reading file chunk:', error)
		return null
	}
}

// Efficient base64 to Uint8Array conversion
const base64ToUint8Array = (base64: string): Uint8Array => {
	const binaryString = atob(base64)
	const bytes = new Uint8Array(binaryString.length)

	for (let i = 0; i < binaryString.length; i++) {
		bytes[i] = binaryString.charCodeAt(i)
	}

	return bytes
}

// Efficient Uint8Array to base64 conversion
const arrayBufferToBase64 = (buffer: Uint8Array): string => {
	let binary = ''
	for (let i = 0; i < buffer.length; i++) {
		binary += String.fromCharCode(buffer[i])
	}
	return encode(binary)
}

const extractAlbumArtFromChunk = (data: Uint8Array, fileName: string): Uint8Array | null => {
	console.log(`Processing file: ${fileName}`)

	// First, try to detect the actual file format from content, regardless of extension
	const actualFormat = detectActualFileFormat(data)

	// Use the detected format instead of file extension
	switch (actualFormat) {
		case 'mp3':
			console.log(`Using MP3 extraction for ${fileName}`)
			const mp3Result = extractMP3AlbumArtSafe(data)
			if (mp3Result) return mp3Result
			break
		case 'm4a':
		case 'mp4':
			console.log(`Using M4A extraction for ${fileName}`)
			const m4aResult = extractM4AAlbumArtSafe(data)
			if (m4aResult) return m4aResult
			break
		default:
			// Fallback to extension-based detection for other formats
			const extension = fileName.toLowerCase().split('.').pop()
			console.log(`Falling back to extension-based detection: ${extension}`)
			switch (extension) {
				case 'mp3':
					const mp3Fallback = extractMP3AlbumArtSafe(data)
					if (mp3Fallback) return mp3Fallback
					break
				case 'm4a':
				case 'mp4':
					const m4aFallback = extractM4AAlbumArtSafe(data)
					if (m4aFallback) return m4aFallback
					break
				default:
					console.log(`Unsupported format: ${extension}`)
			}
	}

	// Final fallback: try both extraction methods regardless of format
	console.log('Format detection failed, trying both extraction methods...')

	// Try M4A extraction first (more common for renamed files)
	console.log('Trying M4A extraction as fallback...')
	const m4aFallback = extractM4AAlbumArtSafe(data)
	if (m4aFallback) {
		console.log('M4A fallback extraction successful')
		return m4aFallback
	}

	// Try MP3 extraction as last resort
	console.log('Trying MP3 extraction as fallback...')
	const mp3Fallback = extractMP3AlbumArtSafe(data)
	if (mp3Fallback) {
		console.log('MP3 fallback extraction successful')
		return mp3Fallback
	}

	console.log('All extraction methods failed')
	return null
}

// Detect actual file format from file content, not extension
const detectActualFileFormat = (data: Uint8Array): string | null => {
	if (data.length < 12) return null

	console.log(`Analyzing file content for format detection...`)

	// Check for M4A/MP4 format first (ftyp atom)
	if (isValidM4AFile(data)) {
		console.log('File format detected as M4A/MP4 from content')
		return 'm4a'
	}

	// Check for MP3 format (ID3v2 header or MPEG sync)
	if (isValidMP3File(data)) {
		console.log('File format detected as MP3 from content')
		return 'mp3'
	}

	// Additional checks for edge cases
	if (isLikelyM4AFile(data)) {
		console.log('File likely M4A/MP4 based on content patterns')
		return 'm4a'
	}

	if (isLikelyMP3File(data)) {
		console.log('File likely MP3 based on content patterns')
		return 'mp3'
	}

	console.log('Could not detect file format from content, falling back to extension')
	return null
}

// Check if file is actually MP3 format
const isValidMP3File = (data: Uint8Array): boolean => {
	if (data.length < 10) return false

	// Check for ID3v2 header
	if (data[0] === 0x49 && data[1] === 0x44 && data[2] === 0x33) {
		return true
	}

	// Check for MPEG sync bytes (0xFF followed by 0xE0-0xFF)
	// Look for MPEG sync in the first few KB
	const searchLength = Math.min(1024, data.length)
	for (let i = 0; i < searchLength - 1; i++) {
		if (data[i] === 0xff && (data[i + 1] & 0xe0) === 0xe0) {
			return true
		}
	}

	return false
}

const extractM4AAlbumArtSafe = (data: Uint8Array): Uint8Array | null => {
	try {
		if (!data || data.length < 16) {
			console.warn('M4A data too small or invalid')
			return null
		}

		console.log('Attempting M4A album art extraction...')

		// Check for valid M4A/MP4 file by looking for ftyp atom
		if (isValidM4AFile(data)) {
			console.log('Standard M4A/MP4 format detected, using atom parser')
			return extractAlbumArtFromAtoms(data, 0, data.length)
		}

		// If standard detection fails, try alternative approach
		console.log('Standard M4A detection failed, trying alternative approach...')

		// Look for cover art atoms directly without strict format validation
		const alternativeResult = extractAlbumArtFromAtomsAlternative(data, 0, data.length)
		if (alternativeResult) {
			console.log('Alternative M4A extraction successful')
			return alternativeResult
		}

		console.log('All M4A extraction methods failed')
		return null
	} catch (error) {
		console.error('Error in M4A album art extraction:', error)
		return null
	}
}

// Alternative M4A extraction that's more lenient
const extractAlbumArtFromAtomsAlternative = (
	data: Uint8Array,
	start: number,
	end: number,
	depth: number = 0,
): Uint8Array | null => {
	// Prevent excessive recursion
	if (depth > 15) return null

	let offset = start

	while (offset < end - 8) {
		if (offset + 8 > data.length) break

		const atomSize =
			(data[offset] << 24) | (data[offset + 1] << 16) | (data[offset + 2] << 8) | data[offset + 3]

		// More lenient size validation
		if (atomSize <= 0 || atomSize > end - offset || atomSize > data.length - offset) {
			// Try to find next valid atom
			offset += 4
			continue
		}

		const atomType = String.fromCharCode(
			data[offset + 4],
			data[offset + 5],
			data[offset + 6],
			data[offset + 7],
		)

		console.log(`Found atom: ${atomType} at offset ${offset}, size: ${atomSize}`)

		// Handle container atoms recursively
		if (['moov', 'udta', 'meta', 'ilst'].includes(atomType)) {
			const containerStart = offset + 8
			const skipBytes = atomType === 'meta' ? 4 : 0 // meta atom has 4-byte version/flags

			const result = extractAlbumArtFromAtomsAlternative(
				data,
				containerStart + skipBytes,
				offset + atomSize,
				depth + 1,
			)
			if (result) return result
		}
		// Handle cover art atom directly
		else if (atomType === 'covr') {
			console.log('Found covr atom, attempting to parse...')
			const result = parseCoverAtom(data, offset, atomSize)
			if (result) {
				console.log('Successfully parsed covr atom')
				return result
			}
		}

		offset += atomSize
	}

	return null
}

// Validate M4A/MP4 file format
const isValidM4AFile = (data: Uint8Array): boolean => {
	if (data.length < 12) return false

	// Look for ftyp atom in the first few atoms
	let offset = 0
	const maxSearchLength = Math.min(2048, data.length) // Search first 2KB for better detection

	while (offset < maxSearchLength - 8) {
		if (offset + 8 > data.length) break

		const atomSize =
			(data[offset] << 24) | (data[offset + 1] << 16) | (data[offset + 2] << 8) | data[offset + 3]

		// Validate atom size
		if (atomSize <= 0 || atomSize > maxSearchLength - offset || atomSize > data.length - offset) {
			break
		}

		const atomType = String.fromCharCode(
			data[offset + 4],
			data[offset + 5],
			data[offset + 6],
			data[offset + 7],
		)

		if (atomType === 'ftyp') {
			// Check for M4A/MP4 compatible brands
			if (offset + 12 <= data.length) {
				const brand = String.fromCharCode(
					data[offset + 8],
					data[offset + 9],
					data[offset + 10],
					data[offset + 11],
				)

				const isValidBrand = [
					'M4A ',
					'M4V ',
					'mp41',
					'mp42',
					'isom',
					'iso2',
					'avc1',
					'3gp4',
					'M4B ',
				].includes(brand)
				if (isValidBrand) {
					console.log(`Valid M4A/MP4 brand detected: ${brand}`)
					return true
				}
			}
		}

		offset += atomSize
	}

	return false
}

// Recursive atom parser with depth limit
const extractAlbumArtFromAtoms = (
	data: Uint8Array,
	start: number,
	end: number,
	depth: number = 0,
): Uint8Array | null => {
	// Prevent excessive recursion
	if (depth > 10) return null

	let offset = start

	while (offset < end - 8) {
		if (offset + 8 > data.length) break

		const atomSize =
			(data[offset] << 24) | (data[offset + 1] << 16) | (data[offset + 2] << 8) | data[offset + 3]

		const atomType = String.fromCharCode(
			data[offset + 4],
			data[offset + 5],
			data[offset + 6],
			data[offset + 7],
		)

		// Validate atom size
		if (atomSize <= 0 || atomSize > end - offset) break

		const atomEnd = Math.min(offset + atomSize, end)

		// Handle container atoms recursively
		if (['moov', 'udta', 'meta', 'ilst'].includes(atomType)) {
			const containerStart = offset + 8
			const skipBytes = atomType === 'meta' ? 4 : 0 // meta atom has 4-byte version/flags

			const result = extractAlbumArtFromAtoms(data, containerStart + skipBytes, atomEnd, depth + 1)

			if (result) return result
		}
		// Handle cover art atom directly
		else if (atomType === 'covr') {
			const result = parseCoverAtom(data, offset, atomSize)
			if (result) return result
		}

		offset += atomSize
	}

	return null
}

// Parse cover art atom
const parseCoverAtom = (data: Uint8Array, offset: number, atomSize: number): Uint8Array | null => {
	try {
		const atomEnd = Math.min(offset + atomSize, data.length)
		let currentOffset = offset + 8 // Skip atom header

		// Look for data atom within cover atom
		while (currentOffset < atomEnd - 8) {
			if (currentOffset + 8 > data.length) break

			const dataAtomSize =
				(data[currentOffset] << 24) |
				(data[currentOffset + 1] << 16) |
				(data[currentOffset + 2] << 8) |
				data[currentOffset + 3]

			const dataAtomType = String.fromCharCode(
				data[currentOffset + 4],
				data[currentOffset + 5],
				data[currentOffset + 6],
				data[currentOffset + 7],
			)

			if (dataAtomSize <= 0 || currentOffset + dataAtomSize > data.length) break

			if (dataAtomType === 'data') {
				// Found data atom containing the actual image
				// M4A data atom structure:
				// - 8 bytes: atom size + type
				// - 4 bytes: version/flags
				// - 4 bytes: reserved
				// - remaining: actual data

				const imageStart = currentOffset + 16 // Skip data atom header + 8 bytes metadata
				const imageEnd = Math.min(currentOffset + dataAtomSize, data.length)

				if (imageStart < imageEnd && imageStart < data.length) {
					const imageData = data.slice(imageStart, imageEnd)

					// Validate that this looks like image data
					if (isValidImageData(imageData)) {
						return imageData
					}
				}
			}

			currentOffset += dataAtomSize
		}

		// Fallback: if no data atom found, try to extract from the covr atom directly
		// Some files might have the image data directly in the covr atom
		const imageStart = offset + 16 // Skip covr atom header + some metadata
		const imageEnd = Math.min(offset + atomSize, data.length)

		if (imageStart < imageEnd && imageStart < data.length) {
			const imageData = data.slice(imageStart, imageEnd)

			// Validate that this looks like image data by checking for common image headers
			if (isValidImageData(imageData)) {
				return imageData
			}
		}

		return null
	} catch (error) {
		console.error('Error parsing cover atom:', error)
		return null
	}
}

// Helper function to validate image data by checking file signatures
const isValidImageData = (data: Uint8Array): boolean => {
	if (data.length < 4) {
		console.log(`Image data too small: ${data.length} bytes`)
		return false
	}

	console.log(`Validating image data, length: ${data.length} bytes`)
	console.log(
		`First 16 bytes: ${Array.from(data.slice(0, 16))
			.map((b) => b.toString(16).padStart(2, '0'))
			.join(' ')}`,
	)

	// Check for JPEG signature (FF D8 FF) - must start at beginning
	if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
		console.log('Valid JPEG signature detected at start')
		return true
	}

	// Check for PNG signature (89 50 4E 47 0D 0A 1A 0A) - must start at beginning
	if (
		data.length >= 8 &&
		data[0] === 0x89 &&
		data[1] === 0x50 &&
		data[2] === 0x4e &&
		data[3] === 0x47 &&
		data[4] === 0x0d &&
		data[5] === 0x0a &&
		data[6] === 0x1a &&
		data[7] === 0x0a
	) {
		console.log('Valid PNG signature detected at start')
		return true
	}

	// Check for GIF signature (GIF87a or GIF89a) - must start at beginning
	if (
		data.length >= 6 &&
		data[0] === 0x47 &&
		data[1] === 0x49 &&
		data[2] === 0x46 && // "GIF"
		((data[3] === 0x38 && data[4] === 0x37 && data[5] === 0x61) || // "87a"
			(data[3] === 0x38 && data[4] === 0x39 && data[5] === 0x61))
	) {
		// "89a"
		console.log('Valid GIF signature detected at start')
		return true
	}

	// Check for BMP signature (BM) - must start at beginning
	if (data[0] === 0x42 && data[1] === 0x4d) {
		console.log('Valid BMP signature detected at start')
		return true
	}

	// Check for WebP signature (RIFF....WEBP) - must start at beginning
	if (
		data.length >= 12 &&
		data[0] === 0x52 &&
		data[1] === 0x49 &&
		data[2] === 0x46 &&
		data[3] === 0x46 && // "RIFF"
		data[8] === 0x57 &&
		data[9] === 0x45 &&
		data[10] === 0x42 &&
		data[11] === 0x50
	) {
		// "WEBP"
		console.log('Valid WebP signature detected at start')
		return true
	}

	// If no standard signature found at start, the image data is corrupted
	console.log('No valid image signature detected at start - image data is corrupted')
	return false
}

const extractMP3AlbumArtSafe = (data: Uint8Array): Uint8Array | null => {
	try {
		if (data.length < 10) return null

		// Check for ID3v2 header
		if (data[0] === 0x49 && data[1] === 0x44 && data[2] === 0x33) {
			const version = data[3]
			const revision = data[4]
			const flags = data[5]

			console.log(`ID3v2.${version} detected, flags: ${flags}`)

			// Calculate tag size based on version
			let tagSize: number
			if (version === 4) {
				// ID3v2.4 uses synchsafe integers
				tagSize =
					((data[6] & 0x7f) << 21) |
					((data[7] & 0x7f) << 14) |
					((data[8] & 0x7f) << 7) |
					(data[9] & 0x7f)
			} else {
				// ID3v2.2 and ID3v2.3 use regular integers
				tagSize = (data[6] << 24) | (data[7] << 16) | (data[8] << 8) | data[9]
			}

			console.log(`Calculated tag size: ${tagSize} bytes`)

			// Add header size (10 bytes)
			tagSize += 10

			// Ensure we don't read beyond available data
			tagSize = Math.min(tagSize, data.length)
			console.log(`Final tag size: ${tagSize} bytes`)

			let offset = 10

			// Handle different ID3v2 versions
			while (offset < tagSize - 10 && offset < data.length - 10) {
				let frameId: string
				let frameSize: number
				let headerSize: number

				if (version === 2) {
					// ID3v2.2 uses 3-byte frame IDs and 3-byte sizes
					if (offset + 6 > data.length) break

					frameId = String.fromCharCode(data[offset], data[offset + 1], data[offset + 2])
					frameSize = (data[offset + 3] << 16) | (data[offset + 4] << 8) | data[offset + 5]
					headerSize = 6

					// Convert ID3v2.2 PIC to APIC equivalent
					if (frameId === 'PIC') {
						frameId = 'APIC'
					}
				} else {
					// ID3v2.3/2.4 uses 4-byte frame IDs and 4-byte sizes
					if (offset + 10 > data.length) break

					frameId = String.fromCharCode(
						data[offset],
						data[offset + 1],
						data[offset + 2],
						data[offset + 3],
					)

					if (version === 4) {
						// ID3v2.4 uses synchsafe integers
						frameSize =
							((data[offset + 4] & 0x7f) << 21) |
							((data[offset + 5] & 0x7f) << 14) |
							((data[offset + 6] & 0x7f) << 7) |
							(data[offset + 7] & 0x7f)
					} else {
						// ID3v2.3 uses regular integers
						frameSize =
							(data[offset + 4] << 24) |
							(data[offset + 5] << 16) |
							(data[offset + 6] << 8) |
							data[offset + 7]
					}
					headerSize = 10
				}

				console.log(`Found frame: ${frameId}, size: ${frameSize}, header: ${headerSize}`)

				// Validate frame size
				frameSize = Math.min(frameSize, data.length - offset - headerSize)

				if (frameId === 'APIC' && frameSize > 0) {
					console.log(`Found APIC frame, size: ${frameSize}`)
					const frameStart = offset + headerSize
					const frameEnd = Math.min(frameStart + frameSize, data.length)
					const frameData = data.slice(frameStart, frameEnd)

					// Parse APIC frame safely
					const result = parseAPICFrame(frameData, version)
					if (result) {
						console.log(`Successfully extracted album art from APIC frame`)
						return result
					}
				}

				// Move to next frame
				if (frameSize <= 0) break
				offset += headerSize + frameSize
			}

			console.log(`No APIC frame found in ID3v2 tag`)
		}

		// Fallback: search for APIC frames more aggressively
		console.log('Trying aggressive APIC frame search...')
		const aggressiveResult = searchForAPICFramesAggressively(data)
		if (aggressiveResult) {
			console.log('Aggressive APIC search successful')
			return aggressiveResult
		}

		return null
	} catch (error) {
		console.error('Error in safe MP3 extraction:', error)
		return null
	}
}

// Aggressive search for APIC frames in case standard parsing fails
const searchForAPICFramesAggressively = (data: Uint8Array): Uint8Array | null => {
	try {
		// Search for APIC frame signatures in the first 1MB
		const searchLength = Math.min(1024 * 1024, data.length)

		for (let i = 0; i < searchLength - 8; i++) {
			// Look for "APIC" string
			if (
				data[i] === 0x41 &&
				data[i + 1] === 0x50 &&
				data[i + 2] === 0x49 &&
				data[i + 3] === 0x43
			) {
				console.log(`Found APIC signature at offset ${i}`)

				// Try to parse as APIC frame
				if (i >= 4) {
					// Read frame size (4 bytes before APIC)
					const frameSize =
						(data[i - 4] << 24) | (data[i - 3] << 16) | (data[i - 2] << 8) | data[i - 1]

					console.log(`Potential APIC frame size: ${frameSize}`)

					if (frameSize > 0 && frameSize < 1000000 && i + frameSize <= data.length) {
						// Max 1MB frame
						const frameData = data.slice(i + 4, i + frameSize)
						const result = parseAPICFrame(frameData, 3) // Assume ID3v2.3
						if (result) {
							console.log('Successfully parsed APIC frame from aggressive search')
							return result
						}
					}
				}
			}
		}

		return null
	} catch (error) {
		console.error('Error in aggressive APIC search:', error)
		return null
	}
}

const parseAPICFrame = (frameData: Uint8Array, version: number = 3): Uint8Array | null => {
	try {
		if (frameData.length < 10) {
			console.log(`APIC frame too small: ${frameData.length} bytes`)
			return null
		}

		console.log(`Parsing APIC frame, version: ${version}, size: ${frameData.length}`)
		let offset = 0

		// Skip text encoding byte
		const textEncoding = frameData[offset]
		console.log(`Text encoding: ${textEncoding}`)
		offset++

		if (version === 2) {
			// ID3v2.2 PIC frame format
			// Skip image format (3 bytes)
			if (offset + 3 > frameData.length) return null
			const imageFormat = String.fromCharCode(
				frameData[offset],
				frameData[offset + 1],
				frameData[offset + 2],
			)
			console.log(`Image format: ${imageFormat}`)
			offset += 3

			// Skip picture type
			if (offset >= frameData.length) return null
			const pictureType = frameData[offset]
			console.log(`Picture type: ${pictureType}`)
			offset++

			// Skip description (null-terminated)
			while (offset < frameData.length && frameData[offset] !== 0) {
				offset++
			}
			if (offset >= frameData.length) return null
			offset++ // Skip null terminator
		} else {
			// ID3v2.3/2.4 APIC frame format
			// Skip MIME type (null-terminated string)
			let mimeType = ''
			while (offset < frameData.length && frameData[offset] !== 0) {
				mimeType += String.fromCharCode(frameData[offset])
				offset++
			}
			if (offset >= frameData.length) return null
			console.log(`MIME type: ${mimeType}`)
			offset++ // Skip null terminator

			// Skip picture type byte
			if (offset >= frameData.length) return null
			const pictureType = frameData[offset]
			console.log(`Picture type: ${pictureType}`)
			offset++

			// Skip description (null-terminated, encoding-dependent)
			if (textEncoding === 0 || textEncoding === 3) {
				// ISO-8859-1 or UTF-8: single-byte null terminator
				while (offset < frameData.length && frameData[offset] !== 0) {
					offset++
				}
				if (offset >= frameData.length) return null
				offset++
			} else if (textEncoding === 1 || textEncoding === 2) {
				// UTF-16: double-byte null terminator
				while (offset < frameData.length - 1) {
					if (frameData[offset] === 0 && frameData[offset + 1] === 0) {
						offset += 2
						break
					}
					offset++
				}
				if (offset >= frameData.length) return null
			}
		}

		// Return remaining data as image
		if (offset < frameData.length) {
			const imageData = frameData.slice(offset)
			console.log(`Image data size: ${imageData.length} bytes`)

			// Validate that we have actual image data
			if (imageData.length > 0) {
				// Changed from > 10 to > 0
				console.log(`Attempting to validate image data...`)

				// Check if the image data starts with a valid signature
				const startsWithValidSignature = isValidImageData(imageData)

				if (startsWithValidSignature) {
					console.log(`Valid image data detected, format: ${getImageFormat(imageData)}`)
					return imageData
				} else {
					console.log(`Image validation failed, trying to find image signature within data...`)
					// Try to find the actual image start within the data
					const extractedImage = findImageWithinData(imageData)
					if (extractedImage) {
						console.log(`Successfully extracted image from embedded data`)
						return extractedImage
					}

					// Final attempt: try to clean the image data
					console.log(`Trying to clean corrupted image data...`)
					const cleanedImage = cleanImageData(imageData)
					if (cleanedImage) {
						console.log(`Successfully cleaned image data`)
						return cleanedImage
					}
				}
			} else {
				console.log(`No image data remaining after parsing headers`)
			}
		}

		return null
	} catch (error) {
		console.error('Error parsing APIC frame:', error)
		return null
	}
}

// Function to find actual image data within APIC frame data
const findImageWithinData = (data: Uint8Array): Uint8Array | null => {
	try {
		console.log(`Searching for image signature in ${data.length} bytes of data`)

		// Search for PNG signature
		for (let i = 0; i < data.length - 8; i++) {
			if (
				data[i] === 0x89 &&
				data[i + 1] === 0x50 &&
				data[i + 2] === 0x4e &&
				data[i + 3] === 0x47 &&
				data[i + 4] === 0x0d &&
				data[i + 5] === 0x0a &&
				data[i + 6] === 0x1a &&
				data[i + 7] === 0x0a
			) {
				console.log(`PNG signature found at offset ${i}`)
				// Extract from the PNG signature onwards, not from the beginning
				const imageData = data.slice(i)
				console.log(`Extracted ${imageData.length} bytes starting from PNG signature`)

				// Validate the extracted data
				if (isValidImageData(imageData)) {
					console.log(`Valid PNG data extracted from offset ${i}`)
					return imageData
				} else {
					console.log(`PNG data validation failed, trying next signature...`)
				}
			}
		}

		// Search for JPEG signature
		for (let i = 0; i < data.length - 2; i++) {
			if (data[i] === 0xff && data[i + 1] === 0xd8 && data[i + 2] === 0xff) {
				console.log(`JPEG signature found at offset ${i}`)
				// Extract from the JPEG signature onwards
				const imageData = data.slice(i)
				console.log(`Extracted ${imageData.length} bytes starting from JPEG signature`)

				if (isValidImageData(imageData)) {
					console.log(`Valid JPEG data extracted from offset ${i}`)
					return imageData
				} else {
					console.log(`JPEG data validation failed, trying next signature...`)
				}
			}
		}

		// Search for GIF signature
		for (let i = 0; i < data.length - 5; i++) {
			if (
				data[i] === 0x47 &&
				data[i + 1] === 0x49 &&
				data[i + 2] === 0x46 && // "GIF"
				((data[i + 3] === 0x38 && data[i + 4] === 0x37 && data[i + 5] === 0x61) || // "87a"
					(data[i + 3] === 0x38 && data[i + 4] === 0x39 && data[i + 5] === 0x61))
			) {
				console.log(`GIF signature found at offset ${i}`)
				// Extract from the GIF signature onwards
				const imageData = data.slice(i)
				console.log(`Extracted ${imageData.length} bytes starting from GIF signature`)

				if (isValidImageData(imageData)) {
					console.log(`Valid GIF data extracted from offset ${i}`)
					return imageData
				} else {
					console.log(`GIF data validation failed, trying next signature...`)
				}
			}
		}

		console.log(`No valid image signature found within data`)
		return null
	} catch (error) {
		console.error('Error searching for image within data:', error)
		return null
	}
}

// Helper function to identify image format
const getImageFormat = (data: Uint8Array): string => {
	if (data.length < 4) return 'unknown'

	// Check for JPEG signature (FF D8 FF)
	if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
		return 'JPEG'
	}

	// Check for PNG signature (89 50 4E 47 0D 0A 1A 0A)
	if (
		data.length >= 8 &&
		data[0] === 0x89 &&
		data[1] === 0x50 &&
		data[2] === 0x4e &&
		data[3] === 0x47 &&
		data[4] === 0x0d &&
		data[5] === 0x0a &&
		data[6] === 0x1a &&
		data[7] === 0x0a
	) {
		return 'PNG'
	}

	// Check for GIF signature (GIF87a or GIF89a)
	if (
		data.length >= 6 &&
		data[0] === 0x47 &&
		data[1] === 0x49 &&
		data[2] === 0x46 && // "GIF"
		((data[3] === 0x38 && data[4] === 0x37 && data[5] === 0x61) || // "87a"
			(data[3] === 0x38 && data[4] === 0x39 && data[5] === 0x61))
	) {
		// "89a"
		return 'GIF'
	}

	// Check for BMP signature (BM)
	if (data[0] === 0x42 && data[1] === 0x4d) {
		return 'BMP'
	}

	// Check for WebP signature (RIFF....WEBP)
	if (
		data.length >= 12 &&
		data[0] === 0x52 &&
		data[1] === 0x49 &&
		data[2] === 0x46 &&
		data[3] === 0x46 && // "RIFF"
		data[8] === 0x57 &&
		data[9] === 0x45 &&
		data[10] === 0x42 &&
		data[11] === 0x50
	) {
		// "WEBP"
		return 'WebP'
	}

	return 'unknown'
}

// Function to clean image data by removing corrupted bytes at the beginning
const cleanImageData = (data: Uint8Array): Uint8Array | null => {
	try {
		console.log(`Cleaning image data of ${data.length} bytes`)
		console.log(
			`First 32 bytes: ${Array.from(data.slice(0, 32))
				.map((b) => b.toString(16).padStart(2, '0'))
				.join(' ')}`,
		)

		// Look for PNG signature
		for (let i = 0; i < Math.min(1000, data.length - 8); i++) {
			if (
				data[i] === 0x89 &&
				data[i + 1] === 0x50 &&
				data[i + 2] === 0x4e &&
				data[i + 3] === 0x47 &&
				data[i + 4] === 0x0d &&
				data[i + 5] === 0x0a &&
				data[i + 6] === 0x1a &&
				data[i + 7] === 0x0a
			) {
				console.log(`Clean PNG signature found at offset ${i}`)
				const cleanData = data.slice(i)
				console.log(`Extracted clean PNG data: ${cleanData.length} bytes`)
				console.log(
					`Clean data first 16 bytes: ${Array.from(cleanData.slice(0, 16))
						.map((b) => b.toString(16).padStart(2, '0'))
						.join(' ')}`,
				)
				return cleanData
			}
		}

		// Look for JPEG signature
		for (let i = 0; i < data.length - 2; i++) {
			if (data[i] === 0xff && data[i + 1] === 0xd8 && data[i + 2] === 0xff) {
				console.log(`Clean JPEG signature found at offset ${i}`)
				const cleanData = data.slice(i)
				console.log(`Extracted clean JPEG data: ${cleanData.length} bytes`)
				return cleanData
			}
		}

		// Look for GIF signature
		for (let i = 0; i < data.length - 5; i++) {
			if (
				data[i] === 0x47 &&
				data[i + 1] === 0x49 &&
				data[i + 2] === 0x46 && // "GIF"
				((data[i + 3] === 0x38 && data[i + 4] === 0x37 && data[i + 5] === 0x61) || // "87a"
					(data[i + 3] === 0x38 && data[i + 4] === 0x39 && data[i + 5] === 0x61))
			) {
				console.log(`Clean GIF signature found at offset ${i}`)
				const cleanData = data.slice(i)
				console.log(`Extracted clean GIF data: ${cleanData.length} bytes`)
				return cleanData
			}
		}

		console.log(`No clean image signature found`)
		return null
	} catch (error) {
		console.error('Error cleaning image data:', error)
		return null
	}
}

// Additional check for M4A files that might not have standard ftyp atom
const isLikelyM4AFile = (data: Uint8Array): boolean => {
	if (data.length < 64) return false

	// Look for common M4A/MP4 patterns
	for (let i = 0; i < Math.min(1024, data.length - 4); i++) {
		// Look for common atom types
		const potentialAtom = String.fromCharCode(data[i], data[i + 1], data[i + 2], data[i + 3])

		if (['moov', 'udta', 'meta', 'ilst', 'covr', 'data'].includes(potentialAtom)) {
			console.log(`Found M4A/MP4 atom: ${potentialAtom} at position ${i}`)
			return true
		}
	}

	return false
}

// Additional check for MP3 files that might not have standard headers
const isLikelyMP3File = (data: Uint8Array): boolean => {
	if (data.length < 64) return false

	// Look for MPEG sync patterns more aggressively
	let syncCount = 0
	const searchLength = Math.min(2048, data.length)

	for (let i = 0; i < searchLength - 1; i++) {
		if (data[i] === 0xff && (data[i + 1] & 0xe0) === 0xe0) {
			syncCount++
			if (syncCount >= 3) {
				// Need multiple sync points to be confident
				console.log(`Found ${syncCount} MPEG sync points`)
				return true
			}
		}
	}

	return false
}

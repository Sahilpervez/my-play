import ITrackData from '@/data/interfafce/ITrackData'
import * as MediaLibrary from 'expo-media-library'
import MusicInfo, { MusicInfoResponse } from './MusicInfo'

export type scanMusicFilesProps = {
	toggleLoadingSongs: (status: boolean) => void
	toggleLoadingImages: (status: boolean) => void
	updateSongImages: (metaData: Map<string, MusicInfoResponse | null>) => void
}

export const scanMusicFiles = async ({
	toggleLoadingImages,
	toggleLoadingSongs,
	updateSongImages,
}: scanMusicFilesProps): Promise<ITrackData[]> => {
	try {
		console.log('Asking permission')
		let permission = await MediaLibrary.getPermissionsAsync()
		console.log(permission)

		if (permission.granted === false && permission.canAskAgain === true) {
			permission = await MediaLibrary.requestPermissionsAsync()
			if (permission.granted === false && permission.canAskAgain === true) {
				permission = await MediaLibrary.requestPermissionsAsync()
			} else if (permission.canAskAgain === false) {
				return []
			}
		}

		const media = await MediaLibrary.getAssetsAsync({
			mediaType: 'audio',
			first: 1000,
		})

		const mp3Files: MediaLibrary.Asset[] = media.assets.filter((a) => {
			return a.filename.endsWith('.mp3') || a.filename.endsWith('.m4a')
		})

		const res: Array<ITrackData> = []

		for (let index = 0; index < mp3Files.length; index++) {
			const file = mp3Files[index]
			// const metaData = await
			const trackData: ITrackData = {
				url: file.uri,
				title: file.filename,
				artwork: {
					url: undefined,
					bytes: undefined,
				},
				artist: { name: extractArtistFromFilename(file.filename) },
				playlists: [],
			}
			res.push(trackData)
		}
		toggleLoadingImages(true)

		const fileUris = [...res.map((file) => file.url)]

		console.log(fileUris)
		MusicInfo.getMusicInfoList(fileUris, {
			picture: true,
			album: false,
			artist: false,
			genre: false,
			title: false,
		})
			.then((metaData: Map<string, MusicInfoResponse | null>) => {
				console.log('IMAGES LOADED {then Block} !!')
				updateSongImages(metaData)
			})
			.catch((error) => {
				console.error(error)
			})
			.finally(() => {
				console.log('IMAGES LOADED {finally Block} !!')
				toggleLoadingImages(false)
			})
		console.log(res.length)

		return res
	} catch (error) {
		console.error(error)
		return []
	} finally {
	}
}

const extractArtistFromFilename = (filename: string) => {
	const parts = filename.split(' - ')
	return parts.length > 1 ? parts[0].trim() : 'Unknown Artist'
}

import ITrackData from '@/data/interfafce/ITrackData'
import { MusicInfoResponse } from '@/helpers/MusicInfo'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'

type MusicState = {
	songs: ITrackData[]
	favorites: Set<string>
	playlists: { [key: string]: string[] } // playlistName -> songIds
	isLoadingSongsData: boolean
	isLoadingSongImages: boolean

	setSongs: (songs: ITrackData[]) => void
	toggleFavorite: (songId: string) => void
	addToPlaylist: (playlist: string, songId: string) => void
	removeFromPlaylist: (playlist: string, songId: string) => void
	loadFromStorage: () => Promise<void>
	updatePictures: (metaData: Map<string, MusicInfoResponse | null>) => void
	toggleIsLoadingSongsImages: (status: boolean) => void
	toggleIsLoadingSongsData: (status: boolean) => void
}

export const useMusicStore = create<MusicState>((set, get) => ({
	songs: [],
	favorites: new Set(),
	playlists: {},
	isLoadingSongImages: false,
	isLoadingSongsData: false,

	setSongs: (songs) => set({ songs }),

	toggleIsLoadingSongsImages: (status) => {
		set({ isLoadingSongImages: status })
	},

	toggleIsLoadingSongsData: (status) => {
		set({ isLoadingSongsData: status })
	},

	toggleFavorite: (songId) => {
		const { favorites } = get()
		const newFavorites = new Set(favorites)
		if (newFavorites.has(songId)) newFavorites.delete(songId)
		else newFavorites.add(songId)

		set({ favorites: newFavorites })
		AsyncStorage.setItem('favorites', JSON.stringify(Array.from(newFavorites)))
	},

	addToPlaylist: (playlist, songId) => {
		const { playlists } = get()
		const updated = { ...playlists }
		updated[playlist] = [...(updated[playlist] || []), songId]
		set({ playlists: updated })
		AsyncStorage.setItem('playlists', JSON.stringify(updated))
	},

	removeFromPlaylist: (playlist, songId) => {
		const { playlists } = get()
		const updated = { ...playlists }
		updated[playlist] = (updated[playlist] || []).filter((id) => id !== songId)
		set({ playlists: updated })
		AsyncStorage.setItem('playlists', JSON.stringify(updated))
	},

	updatePictures: (metaData) => {
		const { songs } = get()
		const updatedSongs = songs.map((song) => {
			const songMetadata = metaData.get(song.url)?.picture?.pictureData ?? undefined
			return {
				...song,
				artwork: { url: songMetadata, bytes: undefined },
			}
		})
		set({ songs: updatedSongs })
	},

	loadFromStorage: async () => {
		const favRaw = await AsyncStorage.getItem('favorites')
		const playlistsRaw = await AsyncStorage.getItem('playlists')

		set({
			favorites: new Set(JSON.parse(favRaw || '[]')),
			playlists: JSON.parse(playlistsRaw || '{}'),
		})
	},
}))

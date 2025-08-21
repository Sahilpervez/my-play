import { scanMusicFiles } from '@/helpers/scanMusic'
import { useMusicStore } from '@/hooks/useMusicStore'
import PlayerProvider from '@/providers/PlayerProvider'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'

const RootNavigation = () => {
	const {
		songs,
		favorites,
		toggleFavorite,
		setSongs,
		loadFromStorage,
		toggleIsLoadingSongsData,
		toggleIsLoadingSongsImages,
		updatePictures,
	} = useMusicStore()

	const [isLoading, setIsLoading] = useState<boolean>(false)

	useEffect(() => {
		const load = async () => {
			// console.log('useEffect in : RootNavigation')
			toggleIsLoadingSongsData(true)
			await loadFromStorage()
			const files = await scanMusicFiles({
				toggleLoadingImages: toggleIsLoadingSongsImages,
				updateSongImages: updatePictures,
				toggleLoadingSongs: toggleIsLoadingSongsData,
			})
			setSongs(files)
			toggleIsLoadingSongsData(false)
		}

		try {
			load()
		} catch (error) {
			console.error(error)
		} finally {
			setIsLoading(false)
		}
	}, [])

	return (
		<>
			<Stack>
				<Stack.Screen
					name="(tabs)"
					options={{
						headerShown: false,
					}}
				/>
			</Stack>
		</>
	)
}

const App = () => {
	return (
		<PlayerProvider>
			<SafeAreaProvider>
				<RootNavigation />
				<StatusBar />
			</SafeAreaProvider>
		</PlayerProvider>
	)
}

export default App

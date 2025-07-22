import ITrackData from '@/data/interfafce/ITrackData'
import { AudioPlayer, setAudioModeAsync, useAudioPlayer } from 'expo-audio'
import { createContext, PropsWithChildren, useContext, useEffect, useState } from 'react'

export type PlayerContextType = {
	player: AudioPlayer | undefined
	currentPlaying: ITrackData | undefined
	setCurrentPlaying: (data: ITrackData | undefined) => void
}

const PlayerContext = createContext<PlayerContextType>({
	player: undefined,
	currentPlaying: undefined,
	setCurrentPlaying: () => {},
})

export default function PlayerProvider({ children }: PropsWithChildren) {
	const [currentPlaying, setCurrentPlaying] = useState<ITrackData | undefined>(undefined)
	const audioPlayer = useAudioPlayer()

	setAudioModeAsync({
		shouldPlayInBackground: true,
		playsInSilentMode: true,
		interruptionModeAndroid: 'duckOthers',
		interruptionMode: 'duckOthers',
		shouldRouteThroughEarpiece: true,
	})

	useEffect(() => {
		audioPlayer.replace({ uri: currentPlaying?.url })
		audioPlayer.play()
	}, [currentPlaying])

	return (
		<PlayerContext.Provider
			value={{
				player: audioPlayer,
				currentPlaying: currentPlaying,
				setCurrentPlaying: setCurrentPlaying,
			}}
		>
			{children}
		</PlayerContext.Provider>
	)
}

export const usePlayer = () => useContext(PlayerContext)

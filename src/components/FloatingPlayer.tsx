import { colors, fontSize } from '@/constants/tokens'
import { usePlayer } from '@/providers/PlayerProvider'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { Asset } from 'expo-asset'
import { useAudioPlayerStatus } from 'expo-audio'
import { Image } from 'expo-image'
import React from 'react'
import { Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import FloatingProgressBar from './FloatingProgressBar'

const FloatingPlayer = React.memo(() => {
	const { player, currentPlaying, setCurrentPlaying } = usePlayer()

	if (currentPlaying === undefined) {
		return <></>
	}

	const assetImage = Asset.fromModule(require('../../assets/unknown_track.png'))

	const { width } = Dimensions.get('window')

	const playerStatus = useAudioPlayerStatus(player!)

	return (
		<TouchableOpacity
			activeOpacity={0.99}
			style={[
				styles.container,
				{ position: 'absolute', left: 8, right: 8, bottom: 78, paddingBottom: 10 },
			]}
		>
			<Image source={currentPlaying.artwork?.url ?? assetImage} style={styles.imageContainer} />
			<View
				style={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'space-between',
					flex: 1,
					maxWidth: width - 16 - 16 - 8 - 50,
					minWidth: width - 16 - 16 - 8 - 50,
				}}
			>
				<View style={{ maxWidth: width - 16 - 16 - 60 - 16 - 8 - 4 - 50 }}></View>
				<Text
					numberOfLines={1}
					style={{
						fontSize: fontSize.base,
						color: colors.text,
						fontWeight: '600',
						textAlign: 'left',
						flex: 1,
					}}
				>
					{currentPlaying!.title}
				</Text>
				<View style={{ flexDirection: 'row', alignItems: 'center' }}>
					<Ionicons
						name="play-skip-back"
						size={20}
						color={'white'}
						style={{ marginRight: 8 }}
					></Ionicons>
					{playerStatus.isBuffering ? (
						<FontAwesome name="spinner" size={20} color={'white'} style={{ marginRight: 8 }} />
					) : (
						<TouchableOpacity
							onPress={() => {
								if (playerStatus.playbackState === 'ended') {
									player?.replace({ uri: currentPlaying.url })
									return
								}
								if (playerStatus.playing === true) {
									player?.pause()
								} else if (playerStatus.playing === false) {
									player?.play()
								}
							}}
						>
							<Ionicons
								name={
									playerStatus.didJustFinish ? 'reload' : playerStatus.playing ? 'pause' : 'play'
								}
								size={20}
								color={'white'}
								style={{ marginRight: 8 }}
							></Ionicons>
						</TouchableOpacity>
					)}
					<Ionicons
						name="play-skip-forward"
						size={20}
						color={'white'}
						style={{ marginRight: 8 }}
					></Ionicons>
				</View>
			</View>
			<FloatingProgressBar />
		</TouchableOpacity>
	)
})

export default FloatingPlayer

const styles = StyleSheet.create({
	container: {
		padding: 8,
		borderRadius: 12,
		backgroundColor: '#252525',
		flexDirection: 'row',
		alignItems: 'center',
	},
	imageContainer: {
		height: 50,
		width: 50,
		backgroundColor: 'white',
		borderRadius: 8,
		marginRight: 8,
	},
})

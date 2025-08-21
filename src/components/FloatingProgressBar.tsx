import { colors } from '@/constants/tokens'
import { usePlayer } from '@/providers/PlayerProvider'
import { useAudioPlayerStatus } from 'expo-audio'
import React, { useMemo, useState } from 'react'
import {
	GestureResponderEvent,
	LayoutChangeEvent,
	StyleSheet,
	TouchableOpacity,
	View,
} from 'react-native'

const FloatingProgressBar = React.memo(() => {
	const { player } = usePlayer()

	if (player === undefined) {
		return <></>
	}
	const playerStatus = useAudioPlayerStatus(player)
	const [completeWidth, setCompleteWidth] = useState<number>(0)

	// Throttle progress updates to reduce re-renders
	const progressPercentage = useMemo(() => {
		return (playerStatus.currentTime / playerStatus.duration) * 100
	}, [playerStatus.currentTime, playerStatus.duration])

	return (
		<TouchableOpacity
			style={styles.barBackgroundStyle}
			onPressOut={async (event: GestureResponderEvent) => {
				const tapLocationX = Math.min(completeWidth, Math.max(0, event.nativeEvent.locationX))
				console.log(`tapLocation x : ${tapLocationX}`)

				const seekTime = (tapLocationX / completeWidth) * player.duration
				await player.seekTo(seekTime)
			}}
			activeOpacity={1}
			hitSlop={5}
			onLayout={(event: LayoutChangeEvent) => {
				setCompleteWidth(event.nativeEvent.layout.width)
			}}
		>
			<View
				style={{
					...styles.barBackgroundStyle,
				}}
			>
				<View
					style={{
						...styles.barBackgroundStyle,
						width: `${progressPercentage}%`,
						backgroundColor: colors.primary,
						alignSelf: 'flex-start',
						marginBottom: 0,
						marginLeft: 0,
					}}
				></View>
			</View>
		</TouchableOpacity>
	)
})

export default FloatingProgressBar

const styles = StyleSheet.create({
	barBackgroundStyle: {
		marginLeft: 8,
		height: 3,
		width: '100%',
		backgroundColor: 'grey',
		position: 'absolute',
		alignSelf: 'flex-end',
		borderRadius: 100,
		marginBottom: 3,
	},
})

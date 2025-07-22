import { colors } from '@/constants/tokens'
import ITrackData from '@/data/interfafce/ITrackData'
import { usePlayer } from '@/providers/PlayerProvider'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Asset } from 'expo-asset'
import { useAudioPlayerStatus } from 'expo-audio'
import { Image } from 'expo-image'
import React, { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import LoaderKitView from 'react-native-loader-kit'

const TrackListItem = (props: { track: ITrackData; isLast: boolean }) => {
	const track = props.track
	const title: string = track.title
	const image: string | undefined = track.artwork === undefined ? undefined : track.artwork?.url
	const artistName: string | undefined = track.artist === undefined ? undefined : track.artist.name

	const assetImage = Asset.fromModule(require('../../assets/unknown_track.png'))

	const { setCurrentPlaying, currentPlaying, player } = usePlayer()

	const playerStatus = useAudioPlayerStatus(player!)

	const [isPlaying, setIsPlaying] = useState<boolean>(false)

	useEffect(() => {
		if (currentPlaying?.url === track.url) {
			setIsPlaying(true)
		} else {
			setIsPlaying(false)
		}
	}, [currentPlaying, playerStatus])

	return (
		<Pressable
			onPress={() => {
				setCurrentPlaying(track)
			}}
		>
			<View style={{ ...trackListCardStyle.container, borderBottomWidth: 0 }}>
				<View>
					<Image source={image ?? assetImage} style={{ borderRadius: 10, height: 70, width: 70 }} />
					{isPlaying ? (
						<View
							style={{
								justifyContent: 'center',
								alignItems: 'center',
								position: 'absolute',
								height: 70,
								width: 70,
								borderRadius: 10,
								backgroundColor: '#00000074',
							}}
						>
							{playerStatus.playing ? (
								<LoaderKitView
									name="LineScaleParty"
									style={{ height: 25, width: 25 }}
									color={'white'}
									animationSpeedMultiplier={0.6}
								/>
							) : playerStatus.didJustFinish ? (
								<Ionicons name="reload" style={{ color: 'white' }} size={25} />
							) : (
								<Ionicons
									name="play"
									style={{
										justifyContent: 'center',
										alignItems: 'center',
										color: 'white',
									}}
									size={25}
								/>
							)}
						</View>
					) : (
						<View></View>
					)}
				</View>

				<View style={trackListCardStyle.descriptionLayoutStyle}>
					<View style={trackListCardStyle.descriptionCardStyle}>
						<Text
							style={{
								...trackListCardStyle.titleTextStyle,
								color: isPlaying ? colors.primary : 'white',
							}}
							numberOfLines={2}
						>
							{title}
						</Text>
						{artistName !== undefined && (
							<Text style={trackListCardStyle.subtitleTextStyle}>{artistName}</Text>
						)}
					</View>
					<View style={{ paddingHorizontal: 7, paddingVertical: 5 }}>
						<MaterialCommunityIcons name="dots-horizontal" size={25} color={'white'} />
					</View>
				</View>
			</View>
			{
				<View
					style={{
						height: 1,
						width: '100%',
						justifyContent: 'center',
						flexDirection: 'row',
					}}
				>
					<View
						style={{ height: 1, width: '70%', backgroundColor: '#ffffff80', opacity: 0.4 }}
					></View>
				</View>
			}
		</Pressable>
	)
}

const trackListCardStyle = StyleSheet.create({
	container: {
		backgroundColor: colors.background,
		flexDirection: 'row',
		alignItems: 'center',
		marginHorizontal: 16,
		marginBottom: 10,
		paddingTop: 10,
	},
	descriptionLayoutStyle: {
		flex: 1,
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginLeft: 10,
	},
	descriptionCardStyle: {
		flex: 1,
		justifyContent: 'space-around',
		marginVertical: 4,
		height: 60,
	},
	titleTextStyle: {
		color: 'white',
		fontWeight: '600',
		fontSize: 18,
		paddingTop: 5,
	},
	subtitleTextStyle: {
		color: '#ffffffaa',
		fontWeight: '400',
		fontSize: 14,
		paddingBottom: 5,
	},
})

export default TrackListItem

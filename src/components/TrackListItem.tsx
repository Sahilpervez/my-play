import { colors } from '@/constants/tokens'
import ITrackData from '@/data/interfafce/ITrackData'
import { useMusicStore } from '@/hooks/useMusicStore'
import { usePlayer } from '@/providers/PlayerProvider'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Asset } from 'expo-asset'
import { setStringAsync } from 'expo-clipboard'
import { Image } from 'expo-image'
import React, { useCallback, useMemo } from 'react'
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import LoaderKitView from 'react-native-loader-kit'

const TrackListItem = React.memo(
	(props: { track: ITrackData; isLast: boolean }) => {
		const track = props.track
		const { setCurrentPlaying, currentPlaying } = usePlayer()
		const { isLoadingSongImages } = useMusicStore()

		// Memoize expensive calculations
		const assetImage = useMemo(
			() => Asset.fromModule(require('../../assets/unknown_track.png')),
			[],
		)

		// Simplified playing state calculation - no useEffect needed
		const isPlaying = currentPlaying?.url === track.url

		// Memoize image source to prevent unnecessary re-renders
		const imageSource = useMemo(() => {
			if (isLoadingSongImages) return assetImage
			return track.artwork?.url ?? assetImage
		}, [track.artwork?.url, isLoadingSongImages, assetImage])

		// Memoize callback functions to prevent recreation
		const handleTrackPress = useCallback(() => {
			console.log(`track : ${track.title ?? 'trackName'}`)
			setCurrentPlaying(track)
		}, [track, setCurrentPlaying])

		const handleDotsPress = useCallback(() => {
			setStringAsync(track.artwork?.url ?? '')
		}, [track.artwork?.url])

		// Memoize styles to prevent recreation
		const titleStyle = useMemo(
			() => [trackListCardStyle.titleTextStyle, { color: isPlaying ? colors.primary : 'white' }],
			[isPlaying],
		)

		const playingOverlayStyle = useMemo(
			() => ({
				justifyContent: 'center' as const,
				alignItems: 'center' as const,
				position: 'absolute' as const,
				height: 70,
				width: 70,
				borderRadius: 10,
				backgroundColor: '#00000074',
			}),
			[],
		)

		return (
			<Pressable
				onPress={handleTrackPress}
				style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}
			>
				<View style={trackListCardStyle.container}>
					<View>
						<Image source={imageSource} style={trackListCardStyle.imageStyle} contentFit="cover" />
						{isPlaying && (
							<View style={playingOverlayStyle}>
								<LoaderKitView
									name="LineScaleParty"
									style={trackListCardStyle.loaderStyle}
									color={'white'}
									animationSpeedMultiplier={0.6}
								/>
							</View>
						)}
					</View>

					<View style={trackListCardStyle.descriptionLayoutStyle}>
						<View style={trackListCardStyle.descriptionCardStyle}>
							<Text style={titleStyle} numberOfLines={2}>
								{track.title}
							</Text>
							{track.artist?.name && (
								<Text style={trackListCardStyle.subtitleTextStyle} numberOfLines={1}>
									{track.artist.name}
								</Text>
							)}
						</View>
						<View style={trackListCardStyle.dotsContainer}>
							<TouchableOpacity onPress={handleDotsPress}>
								<MaterialCommunityIcons name="dots-horizontal" size={25} color={'white'} />
							</TouchableOpacity>
						</View>
					</View>
				</View>
				<View style={trackListCardStyle.separatorContainer}>
					<View style={trackListCardStyle.separator} />
				</View>
			</Pressable>
		)
	},
	(prevProps, nextProps) => {
		// Custom comparison to prevent unnecessary re-renders
		return (
			prevProps.track.url === nextProps.track.url &&
			prevProps.track.title === nextProps.track.title &&
			prevProps.track.artist?.name === nextProps.track.artist?.name &&
			prevProps.track.artwork?.url === nextProps.track.artwork?.url &&
			prevProps.isLast === nextProps.isLast
		)
	},
)

const trackListCardStyle = StyleSheet.create({
	container: {
		backgroundColor: colors.background,
		flexDirection: 'row',
		alignItems: 'center',
		marginHorizontal: 16,
		marginBottom: 10,
		paddingTop: 10,
		borderBottomWidth: 0,
	},
	imageStyle: {
		borderRadius: 10,
		height: 70,
		width: 70,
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
		fontSize: 16,
		paddingTop: 5,
	},
	subtitleTextStyle: {
		color: '#ffffffaa',
		fontWeight: '400',
		fontSize: 12,
		paddingBottom: 5,
	},
	dotsContainer: {
		paddingHorizontal: 7,
		paddingVertical: 5,
	},
	loaderStyle: {
		height: 25,
		width: 25,
	},
	separatorContainer: {
		height: 1,
		width: '100%',
		justifyContent: 'center',
		flexDirection: 'row',
	},
	separator: {
		height: 1,
		width: '70%',
		backgroundColor: '#ffffff80',
		opacity: 0.4,
	},
})

export default TrackListItem

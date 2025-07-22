import { colors } from '@/constants/tokens'
import ITrackData from '@/data/interfafce/ITrackData'
import library from '@/data/library'
import { defaultStyles } from '@/styles'
import { Asset } from 'expo-asset'
import { Image } from 'expo-image'
import React from 'react'
import { FlatList, FlatListProps, StyleSheet, Text, View } from 'react-native'
import TrackListItem from './TrackListItem'
const assetImage = Asset.fromModule(require('../../assets/unknown_track.png'))

export type TracksListProps = Partial<FlatListProps<unknown>> & {
	tracks: Array<ITrackData>
}

const TracksList = ({ tracks, ...filtelistProps }: TracksListProps) => {
	return tracks.length === 0 ? (
		<View>
			<Text style={trackListStyle.emptyTextStyle}>No tracks found</Text>
			<Image source={assetImage} style={trackListStyle.emptyImageStyle} />
		</View>
	) : (
		<FlatList
			scrollEnabled={false}
			style={{ backgroundColor: colors.background }}
			data={tracks}
			ListFooterComponent={<View style={{ height: 200, backgroundColor: 'transparent' }}></View>}
			renderItem={({ item, index }) => {
				return <TrackListItem track={item} isLast={index === library.length - 1} />
			}}
		/>
	)
}

export default TracksList

const trackListStyle = StyleSheet.create({
	emptyTextStyle: {
		...defaultStyles,
		color: colors.textMuted,
		textAlign: 'center',
		marginVertical: 20,
		fontSize: 16,
	},
	emptyImageStyle: {
		alignSelf: 'center',
		borderRadius: 10,
		height: 200,
		width: 200,
		backgroundColor: 'transparent',
	},
})

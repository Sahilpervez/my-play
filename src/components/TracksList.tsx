import { colors } from '@/constants/tokens'
import ITrackData from '@/data/interfafce/ITrackData'
import library from '@/data/library'
import React from 'react'
import { FlatList, FlatListProps, View } from 'react-native'
import TrackListItem from './TrackListItem'

export type TracksListProps = Partial<FlatListProps<unknown>> & {
	tracks: Array<ITrackData>
}

const TracksList = ({ tracks, ...filtelistProps }: TracksListProps) => {
	return (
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

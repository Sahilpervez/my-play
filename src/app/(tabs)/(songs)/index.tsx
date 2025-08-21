import TracksList from '@/components/TracksList'
import { colors } from '@/constants/tokens'
import ITrackData from '@/data/interfafce/ITrackData'
// import library from '@/data/library'
import { trackTitleFilter } from '@/helpers/filter'
import { useMusicStore } from '@/hooks/useMusicStore'
import { defaultStyles } from '@/styles'
import React, { useEffect, useMemo, useState } from 'react'
import { Keyboard, ScrollView, TextInput, TouchableWithoutFeedback, View } from 'react-native'
import LoaderKitView from 'react-native-loader-kit'

const SongsScreen = () => {
	const [search, setSearch] = useState('')

	const [isLoadingData, setisLoadingData] = useState(false)

	const { isLoadingSongsData, songs } = useMusicStore()

	const [tracks, setTracks] = useState<ITrackData[]>([])

	const filteredTracks = useMemo(() => {
		// console.log(`song length : ${songs.length}`)
		if (!search) return songs

		const filteredSongs = songs.filter(trackTitleFilter(search))
		setTracks(filteredSongs)
		return filteredSongs
	}, [search])

	useEffect(() => {
		// console.log('useEffect 1 in : SongsScreen')
		setisLoadingData(isLoadingSongsData)
	}, [isLoadingSongsData])

	useEffect(() => {
		// console.log('useEffect 2 in : SongsScreen')
		setTracks(songs)
	}, [songs])

	return (
		<View style={defaultStyles.container}>
			<View style={{ padding: 12 }}>
				<TextInput
					placeholder="Find a Song"
					placeholderTextColor="gray"
					value={search}
					onChangeText={setSearch}
					style={{
						backgroundColor: '#1e1e1e',
						color: 'white',
						padding: 10,
						borderRadius: 8,
					}}
				/>
			</View>
			<TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
				<ScrollView contentInsetAdjustmentBehavior="automatic">
					{isLoadingData ? (
						<LoaderKitView
							name="BallClipRotatePulse"
							style={{ height: 50, width: 50, alignSelf: 'center', marginTop: 200 }}
							color={colors.textMuted}
							animationSpeedMultiplier={1}
						/>
					) : (
						<TracksList scrollEnabled={true} tracks={tracks} />
					)}
				</ScrollView>
			</TouchableWithoutFeedback>
		</View>
	)
}

export default SongsScreen

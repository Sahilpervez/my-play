import TracksList from '@/components/TracksList'
import library from '@/data/library'
import { trackTitleFilter } from '@/helpers/filter'
import { defaultStyles } from '@/styles'
import React, { useMemo, useState } from 'react'
import {
	Keyboard,
	ScrollView,
	StyleSheet,
	TextInput,
	TouchableWithoutFeedback,
	View,
} from 'react-native'

const SongsScreen = () => {
	const [search, setSearch] = useState('')

	const filteredTracks = useMemo(() => {
		if (!search) return library

		return library.filter(trackTitleFilter(search))
	}, [search])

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
					<TracksList scrollEnabled={true} tracks={filteredTracks} />
				</ScrollView>
			</TouchableWithoutFeedback>
		</View>
	)
}

const styles = StyleSheet.create({
	icon: {
		marginRight: 10,
		color: 'white',
	},
})

export default SongsScreen

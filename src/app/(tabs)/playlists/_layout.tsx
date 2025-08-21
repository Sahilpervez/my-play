import CommonHeader from '@/components/common/CommonHeader'
import { defaultStyles } from '@/styles'
import { Stack } from 'expo-router'
import React from 'react'
import { View } from 'react-native'

const PlaylistsScreenLayout = () => {
	return (
		<View style={defaultStyles.container}>
			<Stack>
				<Stack.Screen
					name="index"
					options={{
						headerTitle: 'Playlists',
						header: () => CommonHeader('Playlists'),
					}}
				/>
			</Stack>
		</View>
	)
}

export default PlaylistsScreenLayout

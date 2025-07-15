import CommonHeader from '@/components/common/CommonHeader'
import { StackScreenWithSearchbar } from '@/constants/layout'
import { defaultStyles } from '@/styles'
import { Stack } from 'expo-router'
import React from 'react'
import { View } from 'react-native'

const ArtistsScreenLayout = () => {
	return (
		<View style={defaultStyles.container}>
			<Stack>
				<Stack.Screen
					name="index"
					options={{
						...StackScreenWithSearchbar,
						headerTitle: 'Artists',
						header: () => CommonHeader('Artists'),
					}}
				/>
			</Stack>
		</View>
	)
}

export default ArtistsScreenLayout

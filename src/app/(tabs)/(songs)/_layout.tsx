import CommonHeader from '@/components/common/CommonHeader'
import { StackScreenWithSearchbar } from '@/constants/layout'
import { defaultStyles } from '@/styles/index'
import { Stack } from 'expo-router'
import React from 'react'
import { View } from 'react-native'

const SongsScreenLayout = () => {
	return (
		<View style={defaultStyles.container}>
			<Stack>
				<Stack.Screen
					name="index"
					options={{
						...StackScreenWithSearchbar,
						headerTitle: 'Songs',
						header: () => CommonHeader('Songs', true),
					}}
				/>
			</Stack>
		</View>
	)
}

export default SongsScreenLayout

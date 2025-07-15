import CommonHeader from '@/components/common/CommonHeader'
import { defaultStyles } from '@/styles'
import { Stack } from 'expo-router'
import React from 'react'
import { View } from 'react-native'

const FavouritesScreenLayout = () => {
	return (
		<View style={defaultStyles.container}>
			<Stack>
				<Stack.Screen
					name="index"
					options={{
						headerTitle: 'Favourites',
						header: () => CommonHeader('Favourites'),
					}}
				/>
			</Stack>
		</View>
	)
}

export default FavouritesScreenLayout

import { defaultStyles } from '@/styles/index'
import { Stack } from 'expo-router'
import React from 'react'
import { Text, View } from 'react-native'

const FavouritesScreen = () => {
	return (
		<View style={defaultStyles.container}>
			<Stack>
				<Stack.Screen />
			</Stack>
			<Text style={defaultStyles.text}>Favourites Screen</Text>
		</View>
	)
}

export default FavouritesScreen

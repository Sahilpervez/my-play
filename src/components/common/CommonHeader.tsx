import { headerStyles } from '@/styles'
import React from 'react'
import { Text, View } from 'react-native'

const CommonHeader = (header: string, isSongScreen: boolean = false) => (
	<View style={{ ...headerStyles.headerContainer, paddingBottom: isSongScreen ? 0 : 12 }}>
		<Text style={headerStyles.headerText}>{header}</Text>
	</View>
)

export default CommonHeader

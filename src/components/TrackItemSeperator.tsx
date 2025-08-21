import React from 'react'
import { StyleSheet, View } from 'react-native'

const TrackItemSeperator = () => {
	return <View style={styles.seperator}></View>
}

export default TrackItemSeperator

const styles = StyleSheet.create({
	seperator: {
		height: 2,
		color: 'white',
	},
})

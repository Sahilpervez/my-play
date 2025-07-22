import React from 'react'
import { StyleSheet } from 'react-native'
import Animated, { StyleProps } from 'react-native-reanimated'

export type MovingTextProps = {
	text: string
	animationThreshold: number
	style?: StyleProps
}

const MovingText = ({ text, animationThreshold, style }: MovingTextProps) => {
	return <Animated.Text numberOfLines={1}></Animated.Text>
}

export default MovingText

const styles = StyleSheet.create({})

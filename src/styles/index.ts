import { colors, fontSize } from '@/constants/tokens'
import { StyleSheet } from 'react-native'

export const defaultStyles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: colors.background,
	},
	text: {
		fontSize: fontSize.base,
		color: colors.text,
	},
})

export const headerStyles = StyleSheet.create({
	headerContainer: {
		backgroundColor: colors.background,
		paddingTop: 70, // safe area padding (adjust as needed)
		paddingHorizontal: 16,
		paddingBottom: 12,
		borderColor: '#000000',
	},
	headerText: {
		fontSize: fontSize.hlg,
		fontWeight: '600',
		color: colors.text,
	},
})

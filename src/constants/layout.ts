import { NativeStackNavigationOptions } from '@react-navigation/native-stack'
import { colors, fontSize } from './tokens'

export const StackScreenWithSearchbar: NativeStackNavigationOptions = {
	// headerLargeTitle: true,
	// headerLargeStyle: {
	// 	backgroundColor: colors.background,
	// },
	// headerLargeTitleStyle: {
	// 	color: colors.text,
	// 	fontSize: fontSize.hlg,
	// },
	headerStyle: {
		backgroundColor: colors.background,
	},
	headerTitleStyle: {
		fontSize: fontSize.hlg,
		color: colors.text,
	},
	headerTintColor: colors.text,
	headerTransparent: false,
	headerBlurEffect: 'prominent',
	headerShadowVisible: false,
}

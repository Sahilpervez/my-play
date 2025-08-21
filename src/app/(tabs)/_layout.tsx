import FloatingPlayer from '@/components/FloatingPlayer'
import { colors, fontSize } from '@/constants/tokens'
import { usePlayer } from '@/providers/PlayerProvider'
import { FontAwesome, FontAwesome6, MaterialCommunityIcons } from '@expo/vector-icons'
import { BlurView } from '@react-native-community/blur'
import { Tabs } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const TabsNavigation = () => {
	const screenInsets = useSafeAreaInsets()

	const [showFloatingPlayer, setShowFloatingPlayer] = useState<boolean>(false)

	const { currentPlaying } = usePlayer()

	useEffect(() => {
		if (currentPlaying !== undefined) {
			// console.log('useEffect in : TabsNavigation')
			setShowFloatingPlayer(true)
		}
	}, [currentPlaying])

	return (
		<>
			<Tabs
				screenOptions={{
					tabBarActiveTintColor: colors.primary,
					tabBarLabelStyle: {
						fontSize: fontSize.xs,
						fontWeight: '500',
					},
					headerShown: false,
					tabBarStyle: {
						height: 74,
						position: 'absolute',
						borderTopLeftRadius: 20,
						borderTopRightRadius: 20,
						borderTopWidth: 0,
						paddingTop: 4,
						backgroundColor: 'transparent',
					},
					tabBarBackground: () => (
						<View
							style={{
								height: '100%',
								width: '100%',
								borderTopLeftRadius: 20,
								borderTopRightRadius: 20,
								overflow: 'hidden',
								backgroundColor: 'transparent',
								paddingBottom: screenInsets.bottom,
							}}
						>
							<BlurView
								blurType="dark"
								blurAmount={100}
								style={{
									...StyleSheet.absoluteFillObject,
									overflow: 'hidden',
									backgroundColor: '#ffffff0b',
								}}
							/>
						</View>
					),
				}}
			>
				<Tabs.Screen
					name="favourites"
					options={{
						title: 'Favourites',
						tabBarIcon: ({ color }) => <FontAwesome name="heart" size={20} color={color} />,
					}}
				/>
				<Tabs.Screen
					name="playlists"
					options={{
						title: 'PlayLists',
						tabBarIcon: ({ color }) => (
							<MaterialCommunityIcons name="playlist-music" size={20} color={color} />
						),
					}}
				/>
				<Tabs.Screen
					name="(songs)"
					options={{
						title: 'Songs',
						tabBarIcon: ({ color }) => <FontAwesome name="music" size={20} color={color} />,
					}}
				/>
				<Tabs.Screen
					name="artists"
					options={{
						title: 'Artists',
						tabBarIcon: ({ color }) => <FontAwesome6 name="users-line" size={20} color={color} />,
					}}
				/>
			</Tabs>
			{showFloatingPlayer === true ? <FloatingPlayer /> : <></>}
		</>
	)
}

export default TabsNavigation

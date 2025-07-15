import PlayerProvider from '@/providers/PlayerProvider'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'

const RootNavigation = () => {
	return (
		<>
			<Stack>
				<Stack.Screen
					name="(tabs)"
					options={{
						headerShown: false,
					}}
				/>
			</Stack>
		</>
	)
}

const App = () => {
	return (
		<PlayerProvider>
			<SafeAreaProvider>
				<RootNavigation />
				<StatusBar />
			</SafeAreaProvider>
		</PlayerProvider>
	)
}

export default App

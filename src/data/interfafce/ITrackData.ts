import IArtists from './IArtists'
import IArtWork from './IArtWork'
import IPlaylists from './IPlaylists'

export default interface ITrackData {
	url: string
	title: string
	playlists: Array<IPlaylists>
	artist: IArtists | undefined
	artwork: IArtWork | undefined
	rating: number
}

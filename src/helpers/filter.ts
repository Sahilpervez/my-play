import ITrackData from '@/data/interfafce/ITrackData'

export const trackTitleFilter = (title: string) => (track: ITrackData) =>
	track.title.toLowerCase().includes(title.toLowerCase())

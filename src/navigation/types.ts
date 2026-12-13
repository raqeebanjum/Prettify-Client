export type RootStackParamList = {
  Main: undefined;
  Player: undefined;
  Lyrics: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Search: undefined;
  Library: undefined;
};

export type AlbumRouteParamList = {
  Album: { albumId: string; albumName: string };
};

export type HomeStackParamList = AlbumRouteParamList & {
  HomeHome: undefined;
};

export type LibraryStackParamList = AlbumRouteParamList & {
  LibraryHome: undefined;
  AllTracks: undefined;
  Albums: undefined;
  Artists: undefined;
  Artist: { artistId: string; artistName: string };
  Settings: undefined;
};

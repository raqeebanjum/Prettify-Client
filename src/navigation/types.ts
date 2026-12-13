export type RootStackParamList = {
  Main: undefined;
  Player: undefined;
  Lyrics: undefined;
};

export type MainTabParamList = {
  Library: undefined;
  Search: undefined;
};

export type LibraryStackParamList = {
  LibraryHome: undefined;
  AllTracks: undefined;
  Albums: undefined;
  Album: { albumId: string; albumName: string };
  Artists: undefined;
  Artist: { artistId: string; artistName: string };
  Settings: undefined;
};

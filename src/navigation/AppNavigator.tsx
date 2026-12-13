import Ionicons from "@expo/vector-icons/Ionicons";
import {
  BottomTabBar,
  createBottomTabNavigator,
  type BottomTabBarProps,
} from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StyleSheet, View } from "react-native";

import type { ServerCredentials } from "../api/client";
import { MiniPlayer } from "../components/MiniPlayer";
import type {
  HomeStackParamList,
  LibraryStackParamList,
  MainTabParamList,
  RootStackParamList,
} from "./types";
import { AllTracksScreen } from "../screens/AllTracksScreen";
import { AlbumScreen } from "../screens/AlbumScreen";
import { AlbumsScreen } from "../screens/AlbumsScreen";
import { ArtistScreen } from "../screens/ArtistScreen";
import { ArtistsScreen } from "../screens/ArtistsScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { LibraryScreen } from "../screens/LibraryScreen";
import { LyricsScreen } from "../screens/LyricsScreen";
import { PlayerScreen } from "../screens/PlayerScreen";
import { SearchScreen } from "../screens/SearchScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { colors } from "../theme";

const RootStack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const LibraryStack = createNativeStackNavigator<LibraryStackParamList>();

type Props = {
  credentials: ServerCredentials;
  onChangeServer: () => Promise<void>;
};

function AppTabBar(props: BottomTabBarProps) {
  return (
    <View style={{ backgroundColor: colors.background }}>
      <MiniPlayer
        onOpen={() => {
          props.navigation.getParent()?.navigate("Player");
        }}
      />
      <BottomTabBar {...props} />
    </View>
  );
}

function MainTabs({ credentials, onChangeServer }: Props) {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.text,
        tabBarHideOnKeyboard: true,
        tabBarInactiveTintColor: colors.faint,
        tabBarIconStyle: { marginTop: 3 },
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: "600" },
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          elevation: 0,
        },
      }}
      tabBar={(props) => <AppTabBar {...props} />}
    >
      <Tab.Screen
        name="Home"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              color={color}
              name={focused ? "home" : "home-outline"}
              size={size}
            />
          ),
        }}
      >
        {() => (
          <HomeStack.Navigator
            screenOptions={{
              contentStyle: { backgroundColor: colors.background },
              headerShown: false,
            }}
          >
            <HomeStack.Screen name="HomeHome">
              {() => <HomeScreen credentials={credentials} />}
            </HomeStack.Screen>
            <HomeStack.Screen name="Album">
              {({ route }) => (
                <AlbumScreen
                  albumId={route.params.albumId}
                  albumName={route.params.albumName}
                  credentials={credentials}
                />
              )}
            </HomeStack.Screen>
          </HomeStack.Navigator>
        )}
      </Tab.Screen>

      <Tab.Screen
        name="Search"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              color={color}
              name={focused ? "search" : "search-outline"}
              size={size}
            />
          ),
        }}
      >
        {() => <SearchScreen credentials={credentials} />}
      </Tab.Screen>

      <Tab.Screen
        name="Library"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              color={color}
              name={focused ? "library" : "library-outline"}
              size={size}
            />
          ),
        }}
      >
        {() => (
          <LibraryStack.Navigator
            screenOptions={{
              contentStyle: { backgroundColor: colors.background },
              headerShown: false,
            }}
          >
            <LibraryStack.Screen name="LibraryHome">
              {() => <LibraryScreen credentials={credentials} />}
            </LibraryStack.Screen>
            <LibraryStack.Screen name="AllTracks">
              {() => <AllTracksScreen credentials={credentials} />}
            </LibraryStack.Screen>
            <LibraryStack.Screen name="Albums">
              {() => <AlbumsScreen credentials={credentials} />}
            </LibraryStack.Screen>
            <LibraryStack.Screen name="Album">
              {({ route }) => (
                <AlbumScreen
                  albumId={route.params.albumId}
                  albumName={route.params.albumName}
                  credentials={credentials}
                />
              )}
            </LibraryStack.Screen>
            <LibraryStack.Screen name="Artists">
              {() => <ArtistsScreen credentials={credentials} />}
            </LibraryStack.Screen>
            <LibraryStack.Screen name="Artist">
              {({ route }) => (
                <ArtistScreen
                  artistId={route.params.artistId}
                  artistName={route.params.artistName}
                  credentials={credentials}
                />
              )}
            </LibraryStack.Screen>
            <LibraryStack.Screen name="Settings">
              {() => (
                <SettingsScreen
                  credentials={credentials}
                  onChangeServer={onChangeServer}
                />
              )}
            </LibraryStack.Screen>
          </LibraryStack.Navigator>
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export function AppNavigator({ credentials, onChangeServer }: Props) {
  return (
    <RootStack.Navigator
      screenOptions={{
        contentStyle: { backgroundColor: colors.background },
        headerShown: false,
      }}
    >
      <RootStack.Screen name="Main">
        {() => (
          <MainTabs
            credentials={credentials}
            onChangeServer={onChangeServer}
          />
        )}
      </RootStack.Screen>
      <RootStack.Screen
        name="Player"
        options={{
          animation: "slide_from_bottom",
          presentation: "fullScreenModal",
        }}
      >
        {() => <PlayerScreen credentials={credentials} />}
      </RootStack.Screen>
      <RootStack.Screen
        name="Lyrics"
        options={{
          animation: "slide_from_bottom",
          presentation: "fullScreenModal",
        }}
      >
        {() => <LyricsScreen credentials={credentials} />}
      </RootStack.Screen>
    </RootStack.Navigator>
  );
}

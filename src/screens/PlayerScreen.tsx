import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  getLyrics,
  type ServerCredentials,
  type TrackLyrics,
} from "../api/client";
import { CoverArt } from "../components/CoverArt";
import { LyricsPreview } from "../components/LyricsPreview";
import { SeekBar } from "../components/SeekBar";
import type { RootStackParamList } from "../navigation/types";
import { usePlayback } from "../playback/PlaybackProvider";
import { colors, shadow } from "../theme";

type Props = {
  credentials: ServerCredentials;
};

type TrackDirection = "next" | "previous";

type TrackTransition = {
  direction: TrackDirection;
  distance: number;
};

const BUTTON_EXIT_DISTANCE = 44;
const AUTO_ENTER_DISTANCE = 24;
const TRACK_CHANGE_TIMEOUT = 600;

export function PlayerScreen({ credentials }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const {
    contextName,
    currentArtworkUrl,
    currentTrack,
    duration,
    hasNext,
    hasPrevious,
    isLoading,
    isPlaying,
    next,
    position,
    previous,
    seekTo,
    togglePlayPause,
  } = usePlayback();
  const dismissY = useRef(new Animated.Value(0)).current;
  const slideX = useRef(new Animated.Value(0)).current;
  const trackOpacity = useRef(new Animated.Value(1)).current;
  const transitionRef = useRef<TrackTransition | null>(null);
  const transitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousTrackIdRef = useRef(currentTrack?.id);
  const changeTrackRef = useRef<
    (direction: TrackDirection, fromSwipe: boolean) => boolean
  >(() => false);
  const dismissOpacity = dismissY.interpolate({
    inputRange: [0, 220],
    outputRange: [1, 0.4],
    extrapolate: "clamp",
  });
  const cardOpacity = Animated.multiply(trackOpacity, dismissOpacity);

  const clearTransitionTimer = useCallback(() => {
    if (transitionTimer.current) {
      clearTimeout(transitionTimer.current);
      transitionTimer.current = null;
    }
  }, []);

  const animateTrackIn = useCallback(
    (fromX: number) => {
      clearTransitionTimer();
      transitionRef.current = null;
      slideX.stopAnimation();
      trackOpacity.stopAnimation();
      slideX.setValue(fromX);
      trackOpacity.setValue(0);

      Animated.parallel([
        Animated.timing(slideX, {
          duration: 240,
          easing: Easing.out(Easing.cubic),
          toValue: 0,
          useNativeDriver: true,
        }),
        Animated.timing(trackOpacity, {
          duration: 200,
          easing: Easing.out(Easing.quad),
          toValue: 1,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [clearTransitionTimer, slideX, trackOpacity],
  );

  const panResponder = useMemo(() => {
    let axis: "horizontal" | "vertical" | null = null;

    const settleVertical = () =>
      Animated.parallel([
        Animated.spring(dismissY, {
          bounciness: 0,
          speed: 20,
          toValue: 0,
          useNativeDriver: true,
        }),
        Animated.timing(trackOpacity, {
          duration: 140,
          easing: Easing.out(Easing.quad),
          toValue: 1,
          useNativeDriver: true,
        }),
      ]).start();

    const settleHorizontal = () =>
      Animated.parallel([
        Animated.spring(slideX, {
          bounciness: 0,
          speed: 20,
          toValue: 0,
          useNativeDriver: true,
        }),
        Animated.timing(trackOpacity, {
          duration: 140,
          easing: Easing.out(Easing.quad),
          toValue: 1,
          useNativeDriver: true,
        }),
      ]).start();

    return PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gesture) => {
        if (transitionRef.current) {
          return false;
        }
        const horizontal =
          Math.abs(gesture.dx) > 8 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy);
        const vertical =
          gesture.dy > 6 && gesture.dy > Math.abs(gesture.dx);
        return horizontal || vertical;
      },
      onPanResponderGrant: () => {
        axis = null;
        dismissY.stopAnimation();
        slideX.stopAnimation();
        trackOpacity.stopAnimation();
      },
      onPanResponderMove: (_event, gesture) => {
        if (axis === null) {
          axis =
            Math.abs(gesture.dx) > Math.abs(gesture.dy)
              ? "horizontal"
              : "vertical";
        }

        if (axis === "horizontal") {
          const offset = Math.min(Math.max(gesture.dx, -width), width);
          slideX.setValue(offset);
          trackOpacity.setValue(1 - Math.min(Math.abs(offset) / width, 1));
          return;
        }

        dismissY.setValue(Math.min(Math.max(0, gesture.dy), 280));
      },
      onPanResponderRelease: (_event, gesture) => {
        const settledAxis = axis;
        axis = null;

        if (settledAxis === "horizontal") {
          const goNext = gesture.dx < -70 || gesture.vx < -0.6;
          const goPrevious = gesture.dx > 70 || gesture.vx > 0.6;

          if (goNext) {
            if (!changeTrackRef.current("next", true)) {
              settleHorizontal();
            }
            return;
          }
          if (goPrevious) {
            if (!changeTrackRef.current("previous", true)) {
              settleHorizontal();
            }
            return;
          }
          settleHorizontal();
          return;
        }

        if (gesture.dy > 100 || gesture.vy > 0.7) {
          navigation.goBack();
          return;
        }
        settleVertical();
      },
      onPanResponderTerminate: () => {
        if (axis === "horizontal") {
          settleHorizontal();
        } else {
          settleVertical();
        }
        axis = null;
      },
    });
  }, [dismissY, navigation, slideX, trackOpacity, transitionRef, width]);

  function changeTrack(direction: TrackDirection, fromSwipe: boolean): boolean {
    if (
      !currentTrack ||
      transitionRef.current ||
      (direction === "next" ? !hasNext : !hasPrevious)
    ) {
      return false;
    }

    const distance = fromSwipe ? width : BUTTON_EXIT_DISTANCE;
    const exitX = direction === "next" ? -distance : distance;
    const transition: TrackTransition = { direction, distance };

    transitionRef.current = transition;
    clearTransitionTimer();
    slideX.stopAnimation();
    trackOpacity.stopAnimation();

    Animated.parallel([
      Animated.timing(slideX, {
        duration: fromSwipe ? 180 : 140,
        easing: Easing.in(Easing.cubic),
        toValue: exitX,
        useNativeDriver: true,
      }),
      Animated.timing(trackOpacity, {
        duration: fromSwipe ? 160 : 120,
        easing: Easing.in(Easing.quad),
        toValue: 0,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (!finished || transitionRef.current !== transition) {
        return;
      }

      if (direction === "next") {
        next();
      } else {
        previous();
      }

      transitionTimer.current = setTimeout(() => {
        if (transitionRef.current !== transition) {
          return;
        }
        animateTrackIn(exitX);
      }, TRACK_CHANGE_TIMEOUT);
    });

    return true;
  }

  changeTrackRef.current = changeTrack;

  useLayoutEffect(() => {
    const trackId = currentTrack?.id;
    if (trackId === previousTrackIdRef.current) {
      return;
    }

    previousTrackIdRef.current = trackId;

    if (!trackId) {
      clearTransitionTimer();
      transitionRef.current = null;
      slideX.stopAnimation();
      trackOpacity.stopAnimation();
      trackOpacity.setValue(1);
      slideX.setValue(0);
      return;
    }

    const transition = transitionRef.current;
    let fromX = AUTO_ENTER_DISTANCE;
    if (transition) {
      fromX =
        transition.direction === "next"
          ? transition.distance
          : -transition.distance;
    }
    animateTrackIn(fromX);
  }, [
    animateTrackIn,
    clearTransitionTimer,
    currentTrack?.id,
    slideX,
    trackOpacity,
  ]);

  useEffect(
    () => () => {
      clearTransitionTimer();
      transitionRef.current = null;
      slideX.stopAnimation();
      trackOpacity.stopAnimation();
      dismissY.stopAnimation();
    },
    [dismissY, slideX, trackOpacity],
  );

  const [lyrics, setLyrics] = useState<TrackLyrics | null>(null);

  useEffect(() => {
    const track = currentTrack;
    if (!track) {
      setLyrics(null);
      return;
    }

    let active = true;
    setLyrics(null);

    getLyrics(credentials, track)
      .then((result) => {
        if (active) {
          setLyrics(result);
        }
      })
      .catch(() => {
        if (active) {
          setLyrics(null);
        }
      });

    return () => {
      active = false;
    };
  }, [credentials, currentTrack]);

  const hasLyrics = lyrics !== null && lyrics.lines.length > 0;
  const artworkSize = Math.min(
    width - 64,
    height * (hasLyrics ? 0.35 : 0.4),
    340,
  );

  return (
    <View
      style={[
        styles.root,
        {
          paddingBottom: insets.bottom + 16,
          paddingTop: insets.top + 8,
        },
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.glow,
          {
            height: artworkSize * 1.05,
            width: artworkSize * 1.05,
          },
        ]}
      />

      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Close player"
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        >
          <Ionicons color={colors.text} name="chevron-down" size={22} />
        </Pressable>
        <Text style={styles.eyebrow}>Now playing</Text>
        <View style={styles.headerSpacer} />
      </View>

      {currentTrack ? (
        <>
          <Animated.View
            style={[
              styles.trackCard,
              {
                opacity: cardOpacity,
                transform: [{ translateX: slideX }, { translateY: dismissY }],
              },
            ]}
          >
            <View style={styles.artWrap}>
              <View {...panResponder.panHandlers}>
                <CoverArt
                  radius={16}
                  size={artworkSize}
                  uri={currentArtworkUrl}
                />
              </View>
            </View>

            <View style={styles.info}>
              <Text numberOfLines={2} style={styles.title}>
                {currentTrack.title}
              </Text>
              <Text numberOfLines={1} style={styles.artist}>
                {currentTrack.artist ?? "Unknown artist"}
              </Text>
              {currentTrack.album ? (
                <Text numberOfLines={1} style={styles.album}>
                  {currentTrack.album}
                </Text>
              ) : null}
            </View>
          </Animated.View>

          <SeekBar duration={duration} onSeek={seekTo} position={position} />

          <View style={styles.controls}>
            <Pressable
              accessibilityLabel="Previous track"
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => changeTrack("previous", false)}
              style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
            >
              <Ionicons color={colors.text} name="play-skip-back" size={30} />
            </Pressable>

            <Pressable
              accessibilityLabel={isPlaying ? "Pause" : "Play"}
              accessibilityRole="button"
              onPress={togglePlayPause}
              style={({ pressed }) => [styles.play, pressed && styles.playPressed]}
            >
              {isLoading ? (
                <ActivityIndicator color={colors.accentInk} />
              ) : (
                <Ionicons
                  color={colors.accentInk}
                  name={isPlaying ? "pause" : "play"}
                  size={32}
                  style={{ marginLeft: isPlaying ? 0 : 3 }}
                />
              )}
            </Pressable>

            <Pressable
              accessibilityLabel="Next track"
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => changeTrack("next", false)}
              style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
            >
              <Ionicons color={colors.text} name="play-skip-forward" size={30} />
            </Pressable>
          </View>

          <Animated.View style={{ opacity: trackOpacity }}>
            {lyrics && lyrics.lines.length > 0 ? (
              <LyricsPreview
                lyrics={lyrics}
                onPress={() => navigation.navigate("Lyrics")}
                position={position}
              />
            ) : (
              <Text numberOfLines={1} style={styles.context}>
                Playing from {contextName}
              </Text>
            )}
          </Animated.View>
        </>
      ) : (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIcon}>
            <Ionicons color={colors.muted} name="musical-notes-outline" size={24} />
          </View>
          <Text style={styles.emptyTitle}>Nothing is playing</Text>
          <Text style={styles.emptyText}>
            Pick a song from your library to start playback.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: colors.background,
    flex: 1,
    paddingHorizontal: 24,
  },
  glow: {
    alignSelf: "center",
    backgroundColor: colors.accent,
    borderRadius: 999,
    opacity: 0.07,
    position: "absolute",
    top: 150,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    height: 44,
    justifyContent: "space-between",
  },
  close: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  pressed: {
    opacity: 0.6,
  },
  headerSpacer: {
    width: 36,
  },
  eyebrow: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.6,
    textTransform: "uppercase",
  },
  trackCard: {
    flex: 1,
  },
  artWrap: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    minHeight: 0,
    paddingVertical: 18,
  },
  info: {
    gap: 3,
  },
  title: {
    color: colors.text,
    fontSize: 25,
    fontWeight: "700",
    letterSpacing: -0.6,
    lineHeight: 30,
  },
  artist: {
    color: colors.textSoft,
    fontSize: 15,
    fontWeight: "500",
  },
  album: {
    color: colors.faint,
    fontSize: 12,
    marginTop: 1,
  },
  controls: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 16,
  },
  skip: {
    alignItems: "center",
    height: 52,
    justifyContent: "center",
    width: 52,
  },
  play: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 999,
    height: 68,
    justifyContent: "center",
    marginHorizontal: 22,
    width: 68,
    ...shadow.glow,
  },
  playPressed: {
    transform: [{ scale: 0.97 }],
  },
  context: {
    color: colors.faint,
    fontSize: 11,
    marginTop: 16,
    textAlign: "center",
  },
  emptyWrap: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    gap: 4,
  },
  emptyIcon: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    height: 56,
    justifyContent: "center",
    marginBottom: 12,
    width: 56,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
  },
  emptyText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
    maxWidth: 240,
    textAlign: "center",
  },
});

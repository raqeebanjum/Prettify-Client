import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getLyrics,
  type ServerCredentials,
  type TrackLyrics,
} from "../api/client";
import { CoverArt } from "../components/CoverArt";
import { formatTime } from "../formatTime";
import { activeLyricIndex } from "../lyrics";
import type { RootStackParamList } from "../navigation/types";
import { usePlayback } from "../playback/PlaybackProvider";
import { colors, layout } from "../theme";

type Props = {
  credentials: ServerCredentials;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Could not load lyrics.";
}

export function LyricsScreen({ credentials }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    currentArtworkUrl,
    currentTrack,
    isPlaying,
    next,
    position,
    previous,
    resume,
    seekTo,
    togglePlayPause,
  } = usePlayback();
  const [lyrics, setLyrics] = useState<TrackLyrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [follow, setFollow] = useState(true);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const lineOffsets = useRef<Record<number, number>>({});
  const viewportHeight = useRef(0);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const track = currentTrack;
    if (!track) {
      setLyrics(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    setLyrics(null);
    setFollow(true);
    lineOffsets.current = {};
    if (resumeTimer.current) {
      clearTimeout(resumeTimer.current);
      resumeTimer.current = null;
    }
    scrollRef.current?.scrollTo({ y: 0, animated: false });

    getLyrics(credentials, track)
      .then((result) => {
        if (active) {
          setLyrics(result);
        }
      })
      .catch((caught) => {
        if (active) {
          setError(errorMessage(caught));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [credentials, currentTrack, reloadKey]);

  useEffect(() => {
    return () => {
      if (resumeTimer.current) {
        clearTimeout(resumeTimer.current);
      }
    };
  }, []);

  const activeIndex =
    lyrics?.synced === true
      ? activeLyricIndex(lyrics.lines, position)
      : -1;

  function scrollToActive(animated: boolean) {
    if (!follow || activeIndex < 0) {
      return;
    }

    const offset = lineOffsets.current[activeIndex];
    if (offset === undefined || viewportHeight.current <= 0) {
      return;
    }

    scrollRef.current?.scrollTo({
      y: Math.max(offset - viewportHeight.current * 0.35, 0),
      animated,
    });
  }

  useEffect(() => {
    scrollToActive(true);
  }, [activeIndex, follow]);

  function pauseFollow() {
    setFollow(false);
    if (resumeTimer.current) {
      clearTimeout(resumeTimer.current);
      resumeTimer.current = null;
    }
  }

  function scheduleFollow() {
    if (resumeTimer.current) {
      clearTimeout(resumeTimer.current);
    }

    resumeTimer.current = setTimeout(() => {
      setFollow(true);
      resumeTimer.current = null;
    }, 4000);
  }

  function handleLinePress(index: number, start: number) {
    seekTo(start);
    resume();
    setFollow(true);
    if (resumeTimer.current) {
      clearTimeout(resumeTimer.current);
      resumeTimer.current = null;
    }

    const offset = lineOffsets.current[index];
    if (offset !== undefined && viewportHeight.current > 0) {
      scrollRef.current?.scrollTo({
        y: Math.max(offset - viewportHeight.current * 0.35, 0),
        animated: true,
      });
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Close lyrics"
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        >
          <Ionicons color={colors.text} name="chevron-down" size={22} />
        </Pressable>
        <View style={styles.headerText}>
          <Text numberOfLines={1} style={styles.title}>
            {currentTrack?.title ?? "Lyrics"}
          </Text>
          <Text numberOfLines={1} style={styles.artist}>
            {currentTrack?.artist ?? "Nothing is playing"}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.stateTitle}>Could not load lyrics</Text>
          <Text style={styles.stateText}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setReloadKey((value) => value + 1)}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : !currentTrack ? (
        <View style={styles.center}>
          <Text style={styles.stateTitle}>Nothing is playing</Text>
          <Text style={styles.stateText}>
            Open a track from your library to see its lyrics.
          </Text>
        </View>
      ) : !lyrics || lyrics.lines.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.stateIcon}>
            <Ionicons
              color={colors.muted}
              name="document-text-outline"
              size={22}
            />
          </View>
          <Text style={styles.stateTitle}>No lyrics for this track</Text>
          <Text style={styles.stateText}>
            Add an .lrc file or embedded lyrics on your server.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.lyricsContent}
          onContentSizeChange={() => scrollToActive(false)}
          onLayout={(event) => {
            viewportHeight.current = event.nativeEvent.layout.height;
            scrollToActive(false);
          }}
          onMomentumScrollEnd={scheduleFollow}
          onScrollBeginDrag={pauseFollow}
          onScrollEndDrag={scheduleFollow}
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          style={styles.scroll}
        >
          <View style={styles.lyricsInner}>
            {lyrics.lines.map((line, index) => {
              const start = line.start;
              const canSeek = start !== undefined && lyrics.synced;
              const active = index === activeIndex;

              return (
                <Pressable
                  accessibilityLabel={
                    canSeek
                      ? `Play from ${formatTime(start)}`
                      : undefined
                  }
                  accessibilityRole={canSeek ? "button" : undefined}
                  accessibilityState={{ selected: active }}
                  disabled={!canSeek}
                  key={index}
                  onLayout={(event) => {
                    lineOffsets.current[index] = event.nativeEvent.layout.y;
                  }}
                  onPress={
                    start !== undefined && lyrics.synced
                      ? () => handleLinePress(index, start)
                      : undefined
                  }
                  style={({ pressed }) => [
                    styles.lineRow,
                    pressed && canSeek && styles.linePressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.line,
                      active && styles.lineActive,
                      !lyrics.synced && styles.linePlain,
                    ]}
                  >
                    {line.value}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      )}

      {currentTrack ? (
        <View style={styles.controls}>
          <CoverArt radius={9} size={44} uri={currentArtworkUrl} />
          <View style={styles.controlsText}>
            <Text numberOfLines={1} style={styles.controlTitle}>
              {currentTrack.title}
            </Text>
            <Text numberOfLines={1} style={styles.controlArtist}>
              {currentTrack.artist ?? "Unknown artist"}
            </Text>
          </View>
          <Pressable
            accessibilityLabel="Previous track"
            accessibilityRole="button"
            hitSlop={8}
            onPress={previous}
            style={({ pressed }) => [
              styles.controlButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              color={colors.textSoft}
              name="play-skip-back"
              size={19}
            />
          </Pressable>
          <Pressable
            accessibilityLabel={isPlaying ? "Pause" : "Play"}
            accessibilityRole="button"
            hitSlop={4}
            onPress={togglePlayPause}
            style={({ pressed }) => [
              styles.controlPlay,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              color={colors.accentInk}
              name={isPlaying ? "pause" : "play"}
              size={21}
              style={{ marginLeft: isPlaying ? 0 : 2 }}
            />
          </Pressable>
          <Pressable
            accessibilityLabel="Next track"
            accessibilityRole="button"
            hitSlop={8}
            onPress={next}
            style={({ pressed }) => [
              styles.controlButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              color={colors.textSoft}
              name="play-skip-forward"
              size={19}
            />
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    backgroundColor: colors.background,
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    paddingBottom: 10,
    paddingHorizontal: 20,
    paddingTop: 8,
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
    opacity: 0.62,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.text,
    fontSize: 16.5,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  artist: {
    color: colors.muted,
    fontSize: 12,
  },
  lyricsContent: {
    paddingBottom: 40,
  },
  lyricsInner: {
    alignSelf: "center",
    maxWidth: layout.maxContent,
    paddingHorizontal: 28,
    paddingTop: 20,
    width: "100%",
  },
  lineRow: {
    borderRadius: 10,
    paddingVertical: 7,
  },
  linePressed: {
    opacity: 0.65,
  },
  line: {
    color: colors.faint,
    fontSize: 22,
    fontWeight: "600",
    lineHeight: 32,
  },
  lineActive: {
    color: colors.text,
  },
  linePlain: {
    color: colors.textSoft,
    fontSize: 18.5,
    fontWeight: "400",
    lineHeight: 30,
  },
  center: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 32,
  },
  stateIcon: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    height: 52,
    justifyContent: "center",
    marginBottom: 14,
    width: 52,
  },
  stateTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.2,
    textAlign: "center",
  },
  stateText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    maxWidth: 280,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    marginTop: 18,
    paddingHorizontal: 22,
    paddingVertical: 11,
  },
  retryText: {
    color: colors.accentInk,
    fontSize: 14,
    fontWeight: "700",
  },
  controls: {
    alignItems: "center",
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 12,
    paddingBottom: 10,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  controlsText: {
    flex: 1,
    gap: 1,
  },
  controlTitle: {
    color: colors.text,
    fontSize: 13.5,
    fontWeight: "600",
  },
  controlArtist: {
    color: colors.muted,
    fontSize: 11.5,
  },
  controlButton: {
    alignItems: "center",
    height: 40,
    justifyContent: "center",
    width: 32,
  },
  controlPlay: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 999,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
});

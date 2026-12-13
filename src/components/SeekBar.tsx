import { useEffect, useMemo, useRef, useState } from "react";
import {
  PanResponder,
  StyleSheet,
  Text,
  View,
  type ViewInstance,
} from "react-native";

import { formatTime } from "../formatTime";
import { colors } from "../theme";

type Props = {
  duration: number;
  onSeek: (seconds: number) => void;
  position: number;
};

export function SeekBar({ duration, onSeek, position }: Props) {
  const [scrubPosition, setScrubPosition] = useState<number | null>(null);
  const [pendingPosition, setPendingPosition] = useState<number | null>(null);
  const seekRef = useRef<ViewInstance>(null);
  const barLeftRef = useRef(0);
  const barWidthRef = useRef(0);
  const scrubRef = useRef<number | null>(null);
  const latest = useRef({ duration, onSeek });
  latest.current = { duration, onSeek };

  useEffect(() => {
    if (pendingPosition === null) {
      return;
    }

    if (Math.abs(position - pendingPosition) < 1) {
      setPendingPosition(null);
    }
  }, [pendingPosition, position]);

  useEffect(() => {
    if (pendingPosition === null) {
      return;
    }

    const timeout = setTimeout(() => setPendingPosition(null), 1500);
    return () => clearTimeout(timeout);
  }, [pendingPosition]);

  const displayPosition = scrubPosition ?? pendingPosition ?? position;
  const progress =
    duration > 0
      ? Math.min(Math.max(displayPosition / duration, 0), 1)
      : 0;

  function measureBar() {
    seekRef.current?.measureInWindow((x, _y, width) => {
      barLeftRef.current = x;
      barWidthRef.current = width;
    });
  }

  const responder = useMemo(() => {
    function updateFromPageX(pageX: number) {
      const total = latest.current.duration;
      const width = barWidthRef.current;
      if (width <= 0 || total <= 0) {
        return;
      }

      const ratio = Math.min(
        Math.max((pageX - barLeftRef.current) / width, 0),
        1,
      );
      const next = ratio * total;
      scrubRef.current = next;
      setScrubPosition(next);
    }

    return PanResponder.create({
      onStartShouldSetPanResponder: () => latest.current.duration > 0,
      onMoveShouldSetPanResponder: () => latest.current.duration > 0,
      onPanResponderGrant: (event) => {
        setPendingPosition(null);
        updateFromPageX(event.nativeEvent.pageX);
      },
      onPanResponderMove: (_event, gesture) => {
        updateFromPageX(gesture.moveX);
      },
      onPanResponderRelease: () => {
        const next = scrubRef.current;
        if (next !== null) {
          latest.current.onSeek(next);
          setPendingPosition(next);
        }
        scrubRef.current = null;
        setScrubPosition(null);
      },
      onPanResponderTerminate: () => {
        scrubRef.current = null;
        setScrubPosition(null);
      },
      onPanResponderTerminationRequest: () => false,
    });
  }, []);

  function handleAccessibilityAction(actionName: string) {
    if (
      duration <= 0 ||
      (actionName !== "increment" && actionName !== "decrement")
    ) {
      return;
    }

    const delta = actionName === "increment" ? 10 : -10;
    const next = Math.min(Math.max(displayPosition + delta, 0), duration);
    onSeek(next);
    setPendingPosition(next);
  }

  return (
    <View style={styles.wrap}>
      <View
        accessibilityActions={[
          { label: "Forward 10 seconds", name: "increment" },
          { label: "Back 10 seconds", name: "decrement" },
        ]}
        accessibilityLabel="Seek in track"
        accessibilityRole="adjustable"
        accessibilityValue={{
          max: Math.round(duration),
          min: 0,
          now: Math.round(displayPosition),
          text: `${formatTime(displayPosition)} of ${formatTime(duration)}`,
        }}
        collapsable={false}
        onAccessibilityAction={(event) =>
          handleAccessibilityAction(event.nativeEvent.actionName)
        }
        onLayout={measureBar}
        ref={seekRef}
        style={styles.seekArea}
        {...responder.panHandlers}
      >
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
        <View
          style={[
            styles.thumb,
            {
              left: `${progress * 100}%`,
              opacity: progress > 0 || scrubPosition !== null ? 1 : 0,
              transform: [{ scale: scrubPosition !== null ? 1.3 : 1 }],
            },
          ]}
        />
      </View>

      <View style={styles.times}>
        <Text style={styles.time}>{formatTime(displayPosition)}</Text>
        <Text style={styles.time}>{formatTime(duration)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 20,
  },
  seekArea: {
    height: 36,
    justifyContent: "center",
  },
  track: {
    backgroundColor: colors.highlight,
    borderRadius: 3,
    height: 5,
    overflow: "hidden",
  },
  fill: {
    backgroundColor: colors.accent,
    borderRadius: 3,
    height: 5,
  },
  thumb: {
    backgroundColor: colors.text,
    borderRadius: 999,
    height: 14,
    marginLeft: -7,
    position: "absolute",
    top: 11,
    width: 14,
  },
  times: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  time: {
    color: colors.faint,
    fontSize: 11,
    fontVariant: ["tabular-nums"],
  },
});

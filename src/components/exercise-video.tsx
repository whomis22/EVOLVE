import Ionicons from '@expo/vector-icons/Ionicons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StyleSheet, View } from 'react-native';

import { Radius } from '@/constants/theme';
import type { Exercise } from '@/data/exercises';
import { EXERCISE_VIDEOS } from '@/data/exercise-videos';
import { usePalette } from '@/hooks/use-palette';
import { ExerciseDemo, ExerciseThumb } from './exercise-thumb';
import { Txt } from './ui';

function Player({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
}

/** Looping demo video, or a placeholder until a licensed video is added. */
export function ExerciseVideo({ exercise, height = 220 }: { exercise: Exercise; height?: number }) {
  const p = usePalette();
  const uri = EXERCISE_VIDEOS[exercise.id];
  return (
    <View style={[styles.wrap, { height, backgroundColor: p.card }]}>
      {uri ? (
        <Player uri={uri} />
      ) : exercise.dbId ? (
        <ExerciseDemo id={exercise.id} height={height} />
      ) : (
        <>
          <ExerciseThumb muscle={exercise.muscle} size="100%" rounded={Radius.xl} />
          <View style={[styles.tag, { backgroundColor: p.card }]}>
            <Ionicons name="videocam-outline" size={12} color={p.textSecondary} />
            <Txt variant="caption" color="secondary">Video example coming soon</Txt>
          </View>
        </>
      )}
    </View>
  );
}

export const hasVideo = (id: string) => !!EXERCISE_VIDEOS[id];

const styles = StyleSheet.create({
  wrap: { borderRadius: Radius.xl, overflow: 'hidden' },
  tag: { position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: Radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
});

<template>
  <div class="music-player">
    <Transition name="slide-up">
      <div v-if="currentSong" class="mini-player" @click="openFullscreen">
        <div class="album-cover" :class="{ rotating: isPlaying }">
          <img :src="currentSong.picUrl || '/default-album.png'" :alt="currentSong.name" />
        </div>
        <div class="song-info">
          <span class="song-name">{{ currentSong.name }}</span>
          <span class="artist-name">{{ currentSong.artist }}</span>
        </div>
        <div class="play-controls">
          <button class="play-btn" @click.stop="togglePlay">
            <span v-if="isPlaying">⏸</span>
            <span v-else>▶️</span>
          </button>
          <button class="close-btn" @click.stop="closePlayer">✕</button>
        </div>
      </div>
    </Transition>

    <Transition name="fullscreen">
      <div v-if="isFullscreen && currentSong" class="fullscreen-player">
        <div class="fullscreen-bg" :style="{ backgroundImage: `url(${currentSong.picUrl || '/default-album.png'})` }"></div>
        <div class="fullscreen-content">
          <button class="close-fullscreen-btn" @click="closeFullscreen">✕</button>
          
          <div class="album-container">
            <div class="album-disc" :class="{ rotating: isPlaying }">
              <img :src="currentSong.picUrl || '/default-album.png'" :alt="currentSong.name" />
            </div>
          </div>
          
          <div class="song-details">
            <h2 class="song-title">{{ currentSong.name }}</h2>
            <p class="song-artist">{{ currentSong.artist }}</p>
            <p class="song-album">{{ currentSong.album }}</p>
          </div>
          
          <div class="progress-bar" @click="seekTo">
            <div class="progress" :style="{ width: progress + '%' }"></div>
          </div>
          <div class="time-info">
            <span>{{ formatTime(currentTime) }}</span>
            <span>{{ formatTime(duration) }}</span>
          </div>
          
          <div class="fullscreen-controls">
            <button class="control-btn" @click="prevSong">⏮️</button>
            <button class="control-btn play-large" @click="togglePlay">
              <span v-if="isPlaying">⏸</span>
              <span v-else>▶️</span>
            </button>
            <button class="control-btn" @click="nextSong">⏭️</button>
          </div>
        </div>
      </div>
    </Transition>

    <audio 
      ref="audioRef" 
      :src="currentSongUrl"
      @timeupdate="onTimeUpdate"
      @ended="onEnded"
      @loadedmetadata="onLoadedMetadata"
      @error="onError"
    ></audio>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  apiBase: {
    type: String,
    default: '/ncm'
  }
})

const emit = defineEmits(['song-change'])

const audioRef = ref(null)
const currentSong = ref(null)
const currentSongUrl = ref('')
const isPlaying = ref(false)
const isFullscreen = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const progress = ref(0)
const playlist = ref([])
const currentIndex = ref(0)

let playPromise = null

const formatTime = (seconds) => {
  if (!seconds || isNaN(seconds)) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

const fetchSongDetail = async (id) => {
  try {
    const response = await fetch(`${props.apiBase}/song/detail?ids=${id}`)
    const data = await response.json()
    if (data.songs && data.songs[0]) {
      const song = data.songs[0]
      return {
        id: song.id,
        name: song.name,
        artist: song.ar ? song.ar.map(a => a.name).join(', ') : '',
        album: song.al ? song.al.name : '',
        picUrl: song.al ? song.al.picUrl : ''
      }
    }
  } catch (error) {
    console.error('获取歌曲详情失败:', error)
  }
  return null
}

const loadSongUrl = async (song) => {
  if (!song) return
  
  try {
    const url = `${props.apiBase}/song/url?id=${song.id}&br=320000`
    const response = await fetch(url)
    const data = await response.json()
    
    if (data.data && data.data[0] && data.data[0].url) {
      currentSongUrl.value = data.data[0].url
      playSong()
    } else {
      console.error('无法获取歌曲URL', data)
    }
  } catch (error) {
    console.error('加载歌曲URL失败:', error)
  }
}

const playSong = async () => {
  if (!audioRef.value || !currentSongUrl.value) return
  
  try {
    playPromise = audioRef.value.play()
    if (playPromise) {
      await playPromise
    }
    isPlaying.value = true
  } catch (error) {
    console.error('播放失败:', error)
    isPlaying.value = false
  }
}

const pauseSong = () => {
  if (!audioRef.value) return
  audioRef.value.pause()
  isPlaying.value = false
}

const togglePlay = () => {
  if (isPlaying.value) {
    pauseSong()
  } else {
    playSong()
  }
}

const onTimeUpdate = () => {
  if (audioRef.value) {
    currentTime.value = audioRef.value.currentTime
    if (duration.value > 0) {
      progress.value = (currentTime.value / duration.value) * 100
    }
  }
}

const onLoadedMetadata = () => {
  if (audioRef.value) {
    duration.value = audioRef.value.duration
  }
}

const onEnded = () => {
  isPlaying.value = false
  progress.value = 0
  nextSong()
}

const onError = (e) => {
  console.error('播放错误:', e)
  isPlaying.value = false
}

const seekTo = (e) => {
  if (!audioRef.value || duration.value === 0) return
  const rect = e.currentTarget.getBoundingClientRect()
  const percent = (e.clientX - rect.left) / rect.width
  audioRef.value.currentTime = percent * duration.value
}

const openFullscreen = () => {
  isFullscreen.value = true
}

const closeFullscreen = () => {
  isFullscreen.value = false
}

const closePlayer = () => {
  pauseSong()
  currentSong.value = null
  currentSongUrl.value = ''
  isFullscreen.value = false
}

const prevSong = () => {
  if (playlist.value.length > 0) {
    currentIndex.value = (currentIndex.value - 1 + playlist.value.length) % playlist.value.length
    playCurrentSong()
  }
}

const nextSong = () => {
  if (playlist.value.length > 0) {
    currentIndex.value = (currentIndex.value + 1) % playlist.value.length
    playCurrentSong()
  }
}

const playCurrentSong = async () => {
  if (playlist.value.length > 0 && currentIndex.value >= 0 && currentIndex.value < playlist.value.length) {
    const song = playlist.value[currentIndex.value]
    
    if (!song.picUrl) {
      const detail = await fetchSongDetail(song.id)
      if (detail) {
        song.picUrl = detail.picUrl
        song.name = detail.name
        song.artist = detail.artist
        song.album = detail.album
      }
    }
    
    currentSong.value = song
    isFullscreen.value = true
    await loadSongUrl(song)
  }
}

const playTrack = async (song) => {
  const existingIndex = playlist.value.findIndex(s => s.id === song.id)
  if (existingIndex !== -1) {
    currentIndex.value = existingIndex
  } else {
    playlist.value = [song]
    currentIndex.value = 0
  }
  
  await playCurrentSong()
}

const playList = async (songs, startIndex = 0) => {
  playlist.value = songs
  currentIndex.value = startIndex
  await playCurrentSong()
}

watch(() => props.apiBase, (newVal) => {
  if (currentSong.value) {
    loadSongUrl(currentSong.value)
  }
})

defineExpose({
  playTrack,
  playList,
  currentSong
})
</script>

<style scoped>
.music-player {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  pointer-events: none;
}

.mini-player {
  position: fixed;
  bottom: 20px;
  right: 20px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 50px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  pointer-events: auto;
  transition: all 0.3s ease;
}

.mini-player:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
}

.album-cover {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
}

.album-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.album-cover.rotating {
  animation: rotate 10s linear infinite;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.song-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.song-name {
  font-weight: 600;
  font-size: 14px;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.artist-name {
  font-size: 12px;
  color: #666;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.play-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.play-btn, .close-btn {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: #667eea;
  color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.play-btn:hover, .close-btn:hover {
  transform: scale(1.1);
}

.close-btn {
  background: #dc3545;
  font-size: 12px;
}

.fullscreen-player {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 2000;
  pointer-events: auto;
}

.fullscreen-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-size: cover;
  background-position: center;
  filter: blur(100px);
  opacity: 0.5;
}

.fullscreen-bg::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
}

.fullscreen-content {
  position: relative;
  z-index: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

.close-fullscreen-btn {
  position: absolute;
  top: 30px;
  right: 30px;
  width: 50px;
  height: 50px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  font-size: 24px;
  cursor: pointer;
  transition: all 0.3s;
}

.close-fullscreen-btn:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: rotate(90deg);
}

.album-container {
  margin: 40px 0;
}

.album-disc {
  width: 280px;
  height: 280px;
  border-radius: 50%;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  padding: 15px;
  box-shadow: 
    0 0 0 8px #333,
    0 0 0 12px #222,
    0 20px 60px rgba(0, 0, 0, 0.5);
  position: relative;
}

.album-disc::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 60px;
  height: 60px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 50%;
}

.album-disc img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.album-disc.rotating {
  animation: rotate 20s linear infinite;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.song-details {
  text-align: center;
  margin-bottom: 30px;
  color: white;
}

.song-title {
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 8px;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
}

.song-artist {
  font-size: 18px;
  opacity: 0.8;
  margin-bottom: 4px;
}

.song-album {
  font-size: 14px;
  opacity: 0.6;
}

.progress-bar {
  width: 100%;
  max-width: 500px;
  height: 6px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 3px;
  cursor: pointer;
  margin-bottom: 8px;
}

.progress {
  height: 100%;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  border-radius: 3px;
  transition: width 0.1s linear;
}

.time-info {
  display: flex;
  justify-content: space-between;
  width: 100%;
  max-width: 500px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  margin-bottom: 30px;
}

.fullscreen-controls {
  display: flex;
  align-items: center;
  gap: 30px;
}

.control-btn {
  width: 60px;
  height: 60px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  color: white;
  font-size: 24px;
  cursor: pointer;
  transition: all 0.3s;
}

.control-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: scale(1.1);
}

.control-btn.play-large {
  width: 80px;
  height: 80px;
  font-size: 32px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.control-btn.play-large:hover {
  transform: scale(1.1);
}

/* Transitions */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.slide-up-enter-from,
.slide-up-leave-to {
  transform: translateY(100%);
  opacity: 0;
}

.fullscreen-enter-active {
  transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.fullscreen-leave-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.fullscreen-enter-from {
  opacity: 0;
}

.fullscreen-enter-from .album-disc,
.fullscreen-enter-from .song-details,
.fullscreen-enter-from .fullscreen-controls {
  transform: scale(0.8);
  opacity: 0;
}

.fullscreen-leave-to {
  opacity: 0;
}

.fullscreen-leave-to .album-disc,
.fullscreen-leave-to .song-details,
.fullscreen-leave-to .fullscreen-controls {
  transform: scale(0.8);
  opacity: 0;
}
</style>

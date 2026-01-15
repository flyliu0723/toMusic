<template>
  <div id="app">
    <div class="nav-tabs">
      <button 
        @click="currentView = 'query'" 
        class="nav-tab"
        :class="{ active: currentView === 'query' }"
      >
        🎵 Meting搜索
      </button>
      <button 
        @click="currentView = 'ncm'" 
        class="nav-tab"
        :class="{ active: currentView === 'ncm' }"
      >
        ☁️ 网易云搜索
      </button>
      <button 
        v-if="showTest"
        @click="currentView = 'test'" 
        class="nav-tab"
        :class="{ active: currentView === 'test' }"
      >
        🧪 API 测试
      </button>
    </div>
    <div class="settings-bar">
      <label class="toggle-switch">
        <input type="checkbox" v-model="showTest">
        <span class="slider"></span>
        <span class="label-text">显示 API 测试</span>
      </label>
    </div>
    <MusicBatchQuery v-if="currentView === 'query'" />
    <NcmSearch v-if="currentView === 'ncm'" @play-song="onPlaySong" @play-all="onPlayAll" />
    <MetingTest v-if="currentView === 'test'" />
    <MusicPlayer ref="musicPlayerRef" api-base="/ncm" />
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import MusicBatchQuery from './components/MusicBatchQuery.vue'
import MetingTest from './components/MetingTest.vue'
import NcmSearch from './components/NcmSearch.vue'
import MusicPlayer from './components/MusicPlayer.vue'

const currentView = ref('query')
const showTest = ref(false)
const musicPlayerRef = ref(null)
const playlist = ref([])
const currentIndex = ref(0)

const onPlaySong = (song) => {
  const newSong = {
    id: song.id,
    name: song.name,
    artist: song.artist || '',
    album: song.album || '',
    picUrl: song.picUrl || ''
  }
  
  const existingIndex = playlist.value.findIndex(s => s.id === song.id)
  if (existingIndex !== -1) {
    currentIndex.value = existingIndex
  } else {
    playlist.value.push(newSong)
    currentIndex.value = playlist.value.length - 1
  }
  
  nextTick(() => {
    if (musicPlayerRef.value) {
      musicPlayerRef.value.playTrack(newSong)
    }
  })
}

const onPlayAll = (songs) => {
  playlist.value = songs
  currentIndex.value = 0
  
  nextTick(() => {
    if (musicPlayerRef.value && songs.length > 0) {
      musicPlayerRef.value.playList(songs, 0)
    }
  })
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
  padding: 20px;
}

#app {
  max-width: 1200px;
  margin: 0 auto;
}

.nav-tabs {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  background: rgba(255, 255, 255, 0.1);
  padding: 8px;
  border-radius: 12px;
  backdrop-filter: blur(10px);
}

.nav-tab {
  flex: 1;
  padding: 14px 24px;
  border: none;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  background: transparent;
  color: rgba(255, 255, 255, 0.7);
}

.nav-tab.active {
  background: white;
  color: #667eea;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.nav-tab:hover:not(.active) {
  background: rgba(255, 255, 255, 0.2);
  color: white;
}

.settings-bar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 16px;
}

.toggle-switch {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  padding: 12px 20px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 8px;
  backdrop-filter: blur(10px);
  transition: background 0.3s;
}

.toggle-switch:hover {
  background: rgba(255, 255, 255, 0.25);
}

.toggle-switch input {
  display: none;
}

.slider {
  position: relative;
  width: 50px;
  height: 26px;
  background-color: #ccc;
  border-radius: 13px;
  transition: 0.4s;
}

.slider:before {
  position: absolute;
  content: "";
  height: 20px;
  width: 20px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  border-radius: 50%;
  transition: 0.4s;
}

input:checked + .slider {
  background-color: #667eea;
}

input:checked + .slider:before {
  transform: translateX(24px);
}

.label-text {
  color: white;
  font-size: 14px;
  font-weight: 500;
}
</style>

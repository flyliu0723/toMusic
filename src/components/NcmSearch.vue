<template>
  <div class="ncm-container">
    <div class="header">
      <h1>🎵 网易云音乐搜索</h1>
      <p>使用 NCM API Enhanced 服务搜索音乐</p>
    </div>

    <div class="tabs">
      <button 
        @click="activeTab = 'search'" 
        class="tab-btn" 
        :class="{ active: activeTab === 'search' }"
      >
        按名称搜索
      </button>
      <button 
        @click="activeTab = 'playlist'" 
        class="tab-btn" 
        :class="{ active: activeTab === 'playlist' }"
      >
        按歌单搜索
      </button>
    </div>

    <div v-if="activeTab === 'search'" class="search-section">
      <div class="search-box">
        <input
          v-model="searchKeyword"
          type="text"
          placeholder="输入歌曲名称..."
          class="search-input"
          @keyup.enter="searchSongs"
        />
        <button @click="searchSongs" class="btn btn-primary" :disabled="isLoading">
          {{ isLoading ? '搜索中...' : '搜索' }}
        </button>
      </div>
      <div class="search-type">
        <label>搜索类型：</label>
        <select v-model="searchType" class="type-select">
          <option :value="1">单曲</option>
          <option :value="10">专辑</option>
          <option :value="100">歌手</option>
          <option :value="1000">歌单</option>
        </select>
      </div>
    </div>

    <div v-if="activeTab === 'playlist'" class="playlist-section">
      <div class="playlist-input">
        <input
          v-model="playlistId"
          type="text"
          placeholder="输入歌单ID，例如：5283165934"
          class="input-field"
        />
        <button @click="searchPlaylist" class="btn btn-primary" :disabled="isLoading">
          {{ isLoading ? '获取中...' : '获取歌单' }}
        </button>
      </div>
    </div>

    <div v-if="results.length > 0" class="results-section">
      <div class="results-header">
        <h2>搜索结果 ({{ results.length }})</h2>
        <div class="header-actions">
          <button 
            v-if="searchType === 1" 
            @click="playAll" 
            class="btn btn-play-all"
            :disabled="isLoading"
          >
            ▶️ 全部播放
          </button>
          <button @click="batchGetUrls" class="btn btn-download" :disabled="isGettingUrls">
            {{ isGettingUrls ? '获取中...' : '批量获取链接' }}
          </button>
          <button @click="exportResults" class="btn btn-secondary">导出结果</button>
          <button @click="clearResults" class="btn btn-clear">清空</button>
        </div>
      </div>
      <div class="results-list">
        <div v-for="(item, index) in results" :key="index" class="result-item">
          <div class="result-info">
            <div class="result-name-section">
              <span class="result-name">{{ item.name }}</span>
              <span v-if="item.artist" class="result-artist">{{ item.artist }}</span>
              <span v-if="item.album" class="result-album">{{ item.album }}</span>
            </div>
            <div class="result-actions">
              <button 
                v-if="searchType === 1" 
                @click="playSong(item)" 
                class="btn btn-play"
              >
                ▶️ 播放
              </button>
              <span class="result-status" :class="item.status">{{ item.statusText }}</span>
            </div>
          </div>
          <div v-if="item.url" class="result-url">
            <input
              type="text"
              :value="item.url"
              readonly
              class="url-input"
            />
            <button @click="copyUrl(item.url)" class="btn btn-copy">复制</button>
            <a :href="item.url" target="_blank" class="btn btn-link">打开</a>
          </div>
        </div>
      </div>
    </div>

    <div v-if="message" class="message" :class="messageType">
      {{ message }}
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import JSZip from 'jszip'

const API_BASE = '/ncm'

const emit = defineEmits(['play-song', 'play-all'])

const activeTab = ref('search')
const searchKeyword = ref('')
const searchType = ref(1)
const playlistId = ref('')
const results = ref([])
const isLoading = ref(false)
const isGettingUrls = ref(false)
const message = ref('')
const messageType = ref('')

const showMessage = (msg, type = 'success') => {
  message.value = msg
  messageType.value = type
  setTimeout(() => {
    message.value = ''
  }, 3000)
}

const searchSongs = async () => {
  if (!searchKeyword.value.trim()) {
    showMessage('请输入搜索关键词', 'error')
    return
  }

  isLoading.value = true
  results.value = []

  try {
    const typeMap = {
      1: 'songs',
      10: 'albums',
      100: 'artists',
      1000: 'playlists'
    }
    const typeName = typeMap[searchType.value] || 'songs'

    const response = await fetch(
      `${API_BASE}/search?keywords=${encodeURIComponent(searchKeyword.value.trim())}&type=${searchType.value}&limit=20`
    )
    const data = await response.json()

    const resultKey = `result.${typeName}`
    const resultData = data.result?.[typeName]

      if (resultData && resultData.length > 0) {
        if (searchType.value === 1) {
          results.value = resultData.map(song => ({
            id: song.id,
            name: song.name,
            artist: song.artists ? song.artists.map(a => a.name).join(', ') : '',
            album: song.album ? song.album.name : '',
            picUrl: song.album ? song.album.picUrl : '',
            url: '',
            status: 'pending',
            statusText: '待获取'
          }))
          showMessage(`找到 ${results.value.length} 首歌曲`)
      } else if (searchType.value === 10) {
        results.value = resultData.map(album => ({
          id: album.id,
          name: album.name,
          artist: album.artist ? album.artist.name : '',
          album: `歌曲数: ${album.size}`,
          url: '',
          status: 'pending',
          statusText: '专辑'
        }))
        showMessage(`找到 ${results.value.length} 张专辑`)
      } else if (searchType.value === 100) {
        results.value = resultData.map(artist => ({
          id: artist.id,
          name: artist.name,
          artist: `专辑数: ${artist.albumSize}`,
          album: `粉丝: ${artist.fansCount}`,
          url: '',
          status: 'pending',
          statusText: '歌手'
        }))
        showMessage(`找到 ${results.value.length} 位歌手`)
      } else if (searchType.value === 1000) {
        results.value = resultData.map(playlist => ({
          id: playlist.id,
          name: playlist.name,
          artist: `创建者: ${playlist.creator.nickname}`,
          album: `歌曲数: ${playlist.trackCount}`,
          url: '',
          status: 'pending',
          statusText: '歌单'
        }))
        showMessage(`找到 ${results.value.length} 个歌单`)
      }
    } else {
      showMessage('未找到结果', 'error')
    }
  } catch (error) {
    console.error('搜索失败:', error)
    showMessage('搜索失败，请检查服务是否启动', 'error')
  }

  isLoading.value = false
}

const searchPlaylist = async () => {
  if (!playlistId.value.trim()) {
    showMessage('请输入歌单ID', 'error')
    return
  }

  isLoading.value = true
  results.value = []

  try {
    const response = await fetch(`${API_BASE}/playlist/detail?id=${playlistId.value.trim()}`)
    const data = await response.json()

    if (data.playlist && data.playlist.tracks) {
      results.value = data.playlist.tracks.slice(0, 100).map((track, index) => ({
        id: track.id,
        name: track.name,
        artist: track.ar ? track.ar.map(a => a.name).join(', ') : '',
        album: track.al ? track.al.name : '',
        picUrl: track.al ? track.al.picUrl : '',
        url: '',
        status: 'pending',
        statusText: `待获取 ${index + 1}/${Math.min(100, data.playlist.tracks.length)}`
      }))
      showMessage(`歌单包含 ${data.playlist.tracks.length} 首歌曲，已加载前100首`)
    } else {
      showMessage('未找到歌单', 'error')
    }
  } catch (error) {
    console.error('获取歌单失败:', error)
    showMessage('获取歌单失败，请检查服务是否启动', 'error')
  }

  isLoading.value = false
}

const batchGetUrls = async () => {
  const pendingItems = results.value.filter(item => item.status === 'pending')
  if (pendingItems.length === 0) {
    showMessage('没有待获取的歌曲')
    return
  }

  isGettingUrls.value = true
  const batchSize = 10

  for (let i = 0; i < results.value.length; i += batchSize) {
    const batch = results.value.slice(i, i + batchSize)
    const ids = batch.map(item => item.id).join(',')

    try {
      const response = await fetch(`${API_BASE}/song/url?id=${ids}&br=320000`)
      const data = await response.json()

      if (data.data) {
        batch.forEach((item, index) => {
          const urlData = data.data.find(d => d.id === item.id)
          if (urlData && urlData.url) {
            item.url = urlData.url
            item.status = 'success'
            item.statusText = '成功'
          } else {
            item.status = 'error'
            item.statusText = '无版权'
          }
        })
      }
    } catch (error) {
      console.error('获取歌曲URL失败:', error)
      batch.forEach(item => {
        item.status = 'error'
        item.statusText = '失败'
      })
    }

    showMessage(`正在获取: ${Math.min(i + batchSize, results.value.length)}/${results.value.length}`)
  }

  const successCount = results.value.filter(r => r.url).length
  showMessage(`获取完成，成功 ${successCount}/${results.value.length}`)
  isGettingUrls.value = false
}

const copyUrl = async (url) => {
  try {
    await navigator.clipboard.writeText(url)
    showMessage('已复制到剪贴板')
  } catch (error) {
    showMessage('复制失败', 'error')
  }
}

const exportResults = () => {
  const content = results.value
    .filter(r => r.url)
    .map(r => `${r.name}\t${r.artist}\t${r.url}`)
    .join('\n')

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `音乐链接_${new Date().getTime()}.txt`
  a.click()
  URL.revokeObjectURL(url)

  showMessage('导出成功')
}

const clearResults = () => {
  results.value = []
  showMessage('结果已清空')
}

const playSong = async (item) => {
  if (!item.picUrl) {
    await fetchSongDetail(item.id).then(detail => {
      if (detail && detail.al && detail.al.picUrl) {
        item.picUrl = detail.al.picUrl
      }
    })
  }
  emit('play-song', {
    id: item.id,
    name: item.name,
    artist: item.artist,
    album: item.album,
    picUrl: item.picUrl || ''
  })
}

const fetchSongDetail = async (id) => {
  try {
    const response = await fetch(`${API_BASE}/song/detail?ids=${id}`)
    const data = await response.json()
    if (data.songs && data.songs[0]) {
      return data.songs[0]
    }
  } catch (error) {
    console.error('获取歌曲详情失败:', error)
  }
  return null
}

const playAll = () => {
  const songs = results.value.map(item => ({
    id: item.id,
    name: item.name,
    artist: item.artist,
    album: item.album,
    picUrl: item.picUrl || ''
  }))
  emit('play-all', songs)
}
</script>

<style scoped>
.ncm-container {
  background: white;
  border-radius: 16px;
  padding: 32px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.header {
  text-align: center;
  margin-bottom: 32px;
}

.header h1 {
  font-size: 32px;
  color: #333;
  margin-bottom: 8px;
}

.header p {
  color: #666;
  font-size: 14px;
}

.tabs {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  background: #f0f0f0;
  padding: 4px;
  border-radius: 8px;
}

.tab-btn {
  flex: 1;
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  background: transparent;
  color: #666;
}

.tab-btn.active {
  background: white;
  color: #d43c33;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.tab-btn:hover:not(.active) {
  background: rgba(255, 255, 255, 0.5);
}

.search-section, .playlist-section {
  margin-bottom: 24px;
}

.search-box {
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
}

.search-input, .input-field {
  flex: 1;
  padding: 12px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.3s;
}

.search-input:focus, .input-field:focus {
  outline: none;
  border-color: #d43c33;
}

.search-type {
  display: flex;
  align-items: center;
  gap: 12px;
}

.search-type label {
  font-weight: 600;
  color: #333;
  font-size: 14px;
}

.type-select {
  padding: 8px 12px;
  border: 2px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
}

.playlist-input {
  display: flex;
  gap: 12px;
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: linear-gradient(135deg, #d43c33 0%, #c93a33 100%);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(212, 60, 51, 0.4);
}

.btn-secondary {
  background: #f0f0f0;
  color: #333;
}

.btn-secondary:hover {
  background: #e0e0e0;
}

.btn-clear {
  background: #dc3545;
  color: white;
}

.btn-clear:hover {
  background: #c82333;
}

.btn-download {
  background: #28a745;
  color: white;
}

.btn-download:hover:not(:disabled) {
  background: #218838;
}

.results-section {
  margin-top: 32px;
}

.results-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.results-header h2 {
  font-size: 20px;
  color: #333;
}

.results-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.result-item {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 16px;
  border-left: 4px solid #d43c33;
}

.result-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  flex-wrap: wrap;
  gap: 8px;
}

.result-name-section {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 200px;
}

.result-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-play {
  padding: 6px 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 12px;
}

.btn-play:hover {
  transform: scale(1.05);
}

.btn-play-all {
  padding: 8px 16px;
  background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
  color: white;
  font-size: 14px;
}

.btn-play-all:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(40, 167, 69, 0.4);
}

.result-name {
  font-weight: 600;
  color: #333;
  font-size: 16px;
}

.result-artist, .result-album {
  font-size: 13px;
  color: #999;
}

.result-status {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}

.result-status.success {
  background: #d4edda;
  color: #155724;
}

.result-status.error {
  background: #f8d7da;
  color: #721c24;
}

.result-status.pending {
  background: #fff3cd;
  color: #856404;
}

.result-url {
  display: flex;
  gap: 8px;
}

.url-input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  font-size: 13px;
  background: white;
  color: #666;
}

.btn-copy {
  padding: 8px 16px;
  background: #d43c33;
  color: white;
}

.btn-copy:hover {
  background: #c93a33;
}

.btn-link {
  padding: 8px 16px;
  background: #28a745;
  color: white;
  text-decoration: none;
  border-radius: 4px;
}

.btn-link:hover {
  background: #218838;
}

.message {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 24px;
  border-radius: 8px;
  color: white;
  font-weight: 600;
  z-index: 1000;
  animation: slideDown 0.3s ease;
}

.message.success {
  background: #28a745;
}

.message.error {
  background: #dc3545;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}
</style>

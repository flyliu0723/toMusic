<template>
  <div class="container">
    <div class="header">
      <h1>🎵 歌单查询</h1>
      <p>输入歌单ID，批量获取音乐地址</p>
    </div>

    <div class="input-section">
      <div class="input-header">
        <label>歌单ID</label>
        <div class="actions">
          <button @click="clearPlaylist" class="btn btn-secondary">清空</button>
          <button @click="loadPlaylistExample" class="btn btn-secondary">示例</button>
        </div>
      </div>
      <input
        v-model="playlistId"
        type="text"
        placeholder="例如：2619366284"
        class="playlist-input"
      />
      <button @click="searchPlaylist" class="btn btn-primary" :disabled="isSearching">
        {{ isSearching ? '获取中...' : '获取歌单' }}
      </button>
    </div>

    <div v-if="results.length > 0" class="results-section">
      <div class="results-header">
        <h2>搜索结果 ({{ results.length }})</h2>
        <div class="header-actions">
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
            </div>
            <span class="result-status" :class="item.status">{{ item.statusText }}</span>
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

const API_BASE = '/api/meting'

const playlistId = ref('17668101694')
const results = ref([])
const isSearching = ref(false)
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

const clearPlaylist = () => {
  playlistId.value = ''
  results.value = []
}

const loadPlaylistExample = () => {
  playlistId.value = '17668101694'
}

const extractSongId = (url) => {
  const match = url.match(/id=(\d+)/)
  return match ? match[1] : ''
}

const searchPlaylist = async () => {
  if (!playlistId.value.trim()) {
    showMessage('请输入歌单ID', 'error')
    return
  }

  isSearching.value = true
  results.value = []

  try {
    const response = await fetch(`${API_BASE}/?type=playlist&id=${playlistId.value.trim()}`)
    const data = await response.json()
    
    console.log("🚀 ~ searchPlaylist ~ data:", data)
    if (data && data.length > 0) {
      for (const song of data) {
        try {
          const songId = song.url ? extractSongId(song.url) : ''
          
          results.value.push({
            name: song.name,
            artist: song.artist,
            url: song.url || '',
            songId: songId,
            status: song.url ? 'success' : 'pending',
            statusText: song.url ? '成功' : '待获取'
          })
        } catch (error) {
          results.value.push({
            name: song.name,
            artist: song.artist,
            url: '',
            songId: '',
            status: 'error',
            statusText: '未找到'
          })
        }
      }
      showMessage(`歌单获取完成，共 ${results.value.length} 首歌曲`)
    } else {
      showMessage('未找到歌单或歌单为空', 'error')
    }
  } catch (error) {
    console.error('获取歌单失败:', error)
    showMessage('获取歌单失败，请检查服务是否启动', 'error')
  }

  isSearching.value = false
}

const batchGetUrls = async () => {
  const pendingItems = results.value.filter(item => item.status === 'pending')
  if (pendingItems.length === 0) {
    showMessage('没有待获取的歌曲')
    return
  }

  isGettingUrls.value = true

  for (let i = 0; i < results.value.length; i++) {
    const item = results.value[i]
    if (item.status !== 'pending') continue

    try {
      const response = await fetch(`${API_BASE}/?type=url&id=${item.songId || extractSongId(item.url)}`)
      const data = await response.json()
      
      if (data && data.url) {
        item.url = data.url
        item.status = 'success'
        item.statusText = '成功'
      } else {
        item.status = 'error'
        item.statusText = '无版权'
      }
    } catch (error) {
      console.error('获取歌曲URL失败:', error)
      item.status = 'error'
      item.statusText = '失败'
    }

    showMessage(`正在获取: ${i + 1}/${results.value.length}`)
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
</script>

<style scoped>
.container {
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

.input-section {
  margin-bottom: 24px;
}

.input-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.input-header label {
  font-weight: 600;
  color: #333;
  font-size: 14px;
}

.actions {
  display: flex;
  gap: 8px;
}

.playlist-input {
  width: 100%;
  padding: 12px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  margin-bottom: 12px;
  transition: border-color 0.3s;
}

.playlist-input:focus {
  outline: none;
  border-color: #667eea;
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
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  width: 100%;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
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
  border-left: 4px solid #667eea;
}

.result-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.result-name-section {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.result-name {
  font-weight: 600;
  color: #333;
  font-size: 16px;
}

.result-artist {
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
  background: #667eea;
  color: white;
}

.btn-copy:hover {
  background: #5568d3;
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

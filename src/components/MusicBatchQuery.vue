<template>
  <div class="container">
    <div class="header">
      <h1>🎵 音乐批量查询</h1>
      <p>输入音乐名称或歌单ID，批量获取音乐地址</p>
    </div>

    <div class="tabs">
      <button 
        @click="activeTab = 'songs'" 
        class="tab-btn" 
        :class="{ active: activeTab === 'songs' }"
      >
        按歌曲名搜索
      </button>
      <button 
        @click="activeTab = 'playlist'" 
        class="tab-btn" 
        :class="{ active: activeTab === 'playlist' }"
      >
        按歌单ID搜索
      </button>
    </div>

    <div v-if="activeTab === 'songs'" class="input-section">
      <div class="input-header">
        <label>音乐名称列表（每行一个）</label>
        <div class="actions">
          <button @click="clearInput" class="btn btn-secondary">清空</button>
          <button @click="loadExample" class="btn btn-secondary">示例</button>
        </div>
      </div>
      <textarea
        v-model="musicInput"
        placeholder="例如：&#10;稻香&#10;晴天&#10;夜曲"
        rows="8"
      ></textarea>
      <button @click="searchMusic" class="btn btn-primary" :disabled="isSearching">
        {{ isSearching ? '搜索中...' : '批量搜索' }}
      </button>
    </div>

    <div v-if="activeTab === 'playlist'" class="input-section">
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
        {{ isSearching ? '搜索中...' : '获取歌单' }}
      </button>
    </div>

    <div v-if="results.length > 0" class="results-section">
      <div class="results-header">
        <h2>搜索结果 ({{ results.length }})</h2>
        <div class="header-actions">
          <button @click="batchDownload" class="btn btn-download" :disabled="isDownloading">
            {{ isDownloading ? '下载中...' : '批量下载' }}
          </button>
          <button @click="exportResults" class="btn btn-secondary">导出结果</button>
        </div>
      </div>
      <div class="results-list">
        <div v-for="(item, index) in results" :key="index" class="result-item">
          <div class="result-info">
            <div class="result-name-section">
              <span class="result-name">{{ item.name }}</span>
              <span v-if="item.artist" class="result-artist">{{ item.artist }}</span>
              <span v-if="item.songId" class="result-id">ID: {{ item.songId }}</span>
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
            <button @click="downloadSong(item)" class="btn btn-download">下载</button>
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
// https://music.163.com/playlist?id=17668101694&uct2=U2FsdGVkX19nuxq4cM7Y7A+P4AriHsjr+TUZY8Tj7tQ=
const activeTab = ref('songs')
const musicInput = ref('')
const playlistId = ref('17668101694')
const results = ref([])
const isSearching = ref(false)
const isDownloading = ref(false)
const message = ref('')
const messageType = ref('')

const showMessage = (msg, type = 'success') => {
  message.value = msg
  messageType.value = type
  setTimeout(() => {
    message.value = ''
  }, 3000)
}

const clearInput = () => {
  musicInput.value = ''
  results.value = []
}

const clearPlaylist = () => {
  playlistId.value = ''
  results.value = []
}

const loadExample = () => {
  musicInput.value = '稻香\n晴天\n夜曲\n青花瓷\n七里香'
}

const loadPlaylistExample = () => {
  playlistId.value = '17668101694'
}

const searchMusic = async () => {
  const names = musicInput.value.split('\n').filter(n => n.trim())
  
  if (names.length === 0) {
    showMessage('请输入音乐名称', 'error')
    return
  }

  isSearching.value = true
  results.value = []

  for (const name of names) {
    try {
      const url = await searchSingleMusic(name.trim())
      results.value.push({
        name: name.trim(),
        url: url,
        status: 'success',
        statusText: '成功'
      })
    } catch (error) {
      results.value.push({
        name: name.trim(),
        url: '',
        status: 'error',
        statusText: '未找到'
      })
    }
  }

  isSearching.value = false
  showMessage(`搜索完成，共找到 ${results.value.filter(r => r.url).length} 首音乐`)
}

const searchSingleMusic = async (name) => {
  const response = await fetch(`/api/meting/?type=name&name=${encodeURIComponent(name)}`)
  const data = await response.json()
  
  if (data && data.length > 0) {
    const song = data[0]
    const urlResponse = await fetch(`/api/meting/?type=url&id=${song.id}`)
    const urlData = await urlResponse.json()
    
    if (urlData && urlData.url) {
      return urlData.url
    }
  }
  
  throw new Error('未找到音乐')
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
    const response = await fetch(`/api/meting/?type=playlist&id=${playlistId.value.trim()}`)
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
            status: song.url ? 'success' : 'error',
            statusText: song.url ? '成功' : '未找到'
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
    showMessage('获取歌单失败', 'error')
  }

  isSearching.value = false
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
    .map(r => `${r.name}\t${r.url}`)
    .join('\n')
  
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = '音乐地址.txt'
  a.click()
  URL.revokeObjectURL(url)
  
  showMessage('导出成功')
}

const downloadSong = async (item) => {
  try {
    const response = await fetch(item.url)
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const fileName = `${item.name}${item.artist ? ' - ' + item.artist : ''}.mp3`
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
    showMessage(`开始下载: ${item.name}`)
  } catch (error) {
    showMessage('下载失败，请尝试直接打开链接', 'error')
  }
}

const batchDownload = async () => {
  const validResults = results.value.filter(r => r.url)
  
  if (validResults.length === 0) {
    showMessage('没有可下载的歌曲', 'error')
    return
  }

  isDownloading.value = true
  showMessage('正在打包下载中...')

  try {
    const zip = new JSZip()
    let successCount = 0

    for (let i = 0; i < validResults.length; i++) {
      const item = validResults[i]
      try {
        const response = await fetch(item.url)
        const blob = await response.blob()
        const fileName = `${item.name}${item.artist ? ' - ' + item.artist : ''}.mp3`
        zip.file(fileName, blob)
        successCount++
        showMessage(`正在打包: ${i + 1}/${validResults.length}`)
      } catch (error) {
        console.error(`下载失败: ${item.name}`, error)
      }
    }

    if (successCount > 0) {
      showMessage('正在生成压缩包...')
      const content = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(content)
      const a = document.createElement('a')
      a.href = url
      a.download = `音乐歌单_${new Date().getTime()}.zip`
      a.click()
      URL.revokeObjectURL(url)
      showMessage(`打包下载完成，共 ${successCount} 首歌曲`)
    } else {
      showMessage('打包失败，没有可下载的歌曲', 'error')
    }
  } catch (error) {
    console.error('打包下载失败:', error)
    showMessage('打包下载失败', 'error')
  }

  isDownloading.value = false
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
  color: #667eea;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.tab-btn:hover:not(.active) {
  background: rgba(255, 255, 255, 0.5);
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

textarea {
  width: 100%;
  padding: 12px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  resize: vertical;
  margin-bottom: 12px;
  transition: border-color 0.3s;
}

textarea:focus {
  outline: none;
  border-color: #667eea;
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

.result-id {
  font-size: 12px;
  color: #667eea;
  font-weight: 500;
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
}

.btn-link:hover {
  background: #218838;
}

.btn-download {
  padding: 8px 16px;
  background: #ffc107;
  color: #333;
}

.btn-download:hover {
  background: #e0a800;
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

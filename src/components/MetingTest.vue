<template>
  <div class="test-container">
    <div class="header">
      <h1>🧪 Meting API 测试工具</h1>
      <p>测试不同音乐平台的搜索接口</p>
    </div>

    <div class="test-section">
      <div class="section-header">
        <h2>平台选择</h2>
      </div>
      <div class="platform-grid">
        <button 
          v-for="platform in platforms" 
          :key="platform.value"
          @click="selectPlatform(platform.value)"
          class="platform-btn"
          :class="{ active: selectedPlatform === platform.value }"
        >
          <span class="platform-icon">{{ platform.icon }}</span>
          <span class="platform-name">{{ platform.name }}</span>
        </button>
      </div>
    </div>

    <div class="test-section">
      <div class="section-header">
        <h2>搜索测试</h2>
      </div>
      <div class="search-controls">
        <input
          v-model="searchKeyword"
          type="text"
          placeholder="输入搜索关键词"
          class="search-input"
          @keyup.enter="testSearch"
        />
        <button @click="testSearch" class="btn btn-primary" :disabled="isLoading">
          {{ isLoading ? '搜索中...' : '搜索' }}
        </button>
      </div>
    </div>

    <div class="test-section">
      <div class="section-header">
        <h2>API 功能测试</h2>
      </div>
      <div class="api-tests">
        <button 
          @click="testSongDetail" 
          class="btn btn-secondary"
          :disabled="!testSongId || isLoading"
        >
          测试歌曲详情 (ID: {{ testSongId || '未选择' }})
        </button>
        <button 
          @click="testPlaylist" 
          class="btn btn-secondary"
          :disabled="!testPlaylistId || isLoading"
        >
          测试歌单 (ID: {{ testPlaylistId || '未选择' }})
        </button>
        <button 
          @click="testUrl" 
          class="btn btn-secondary"
          :disabled="!testSongId || isLoading"
        >
          测试播放地址 (ID: {{ testSongId || '未选择' }})
        </button>
      </div>
      <div class="test-inputs">
        <div class="input-group">
          <label>测试歌曲ID：</label>
          <input v-model="testSongId" type="text" placeholder="例如：2736567965" class="test-input" />
        </div>
        <div class="input-group">
          <label>测试歌单ID：</label>
          <input v-model="testPlaylistId" type="text" placeholder="例如：17668101694" class="test-input" />
        </div>
      </div>
    </div>

    <div v-if="testResults.length > 0" class="test-section">
      <div class="section-header">
        <h2>测试结果</h2>
        <button @click="clearResults" class="btn btn-clear">清空结果</button>
      </div>
      <div class="results-list">
        <div v-for="(result, index) in testResults" :key="index" class="result-item">
          <div class="result-header">
            <span class="result-platform">{{ result.platform }}</span>
            <span class="result-type">{{ result.type }}</span>
            <span class="result-status" :class="result.status">{{ result.statusText }}</span>
          </div>
          <div class="result-content">
            <pre>{{ JSON.stringify(result.data, null, 2) }}</pre>
          </div>
          <div v-if="result.error" class="result-error">
            <strong>错误信息：</strong>{{ result.error }}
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
import Meting from '../utils/meting.js'

const platforms = [
  { value: 'netease', name: '网易云音乐', icon: '🎵' },
  { value: 'tencent', name: 'QQ音乐', icon: '🎶' },
  { value: 'kugou', name: '酷狗音乐', icon: '🎤' },
  { value: 'kuwo', name: '酷我音乐', icon: '🎧' },
  { value: 'bilibili', name: '哔哩哔哩', icon: '📺' },
  { value: 'xiami', name: '虾米音乐', icon: '🎼' }
]

const selectedPlatform = ref('netease')
const searchKeyword = ref('稻香')
const testSongId = ref('2736567965')
const testPlaylistId = ref('17668101694')
const isLoading = ref(false)
const testResults = ref([])
const message = ref('')
const messageType = ref('')

const showMessage = (msg, type = 'success') => {
  message.value = msg
  messageType.value = type
  setTimeout(() => {
    message.value = ''
  }, 3000)
}

const selectPlatform = (platform) => {
  selectedPlatform.value = platform
  showMessage(`已切换到 ${platforms.find(p => p.value === platform).name}`)
}

const addResult = (platform, type, data, status, statusText, error = null) => {
  testResults.value.unshift({
    platform,
    type,
    data,
    status,
    statusText,
    error,
    timestamp: new Date().toLocaleString()
  })
}

const testSearch = async () => {
  if (!searchKeyword.value.trim()) {
    showMessage('请输入搜索关键词', 'error')
    return
  }

  isLoading.value = true
  const platform = selectedPlatform.value
  const platformName = platforms.find(p => p.value === platform).name

  try {
    console.log("🚀 ~ testSearch ~ searchKeyword:", searchKeyword.value)
    const meting = new Meting(platform)
    const result = await meting.search(searchKeyword.value.trim())
    console.log("🚀 ~ testSearch ~ searchKeyword:", searchKeyword)
    console.log("🚀 ~ testSearch ~ result:", result)
    
    if (result && result.length > 0) {
      addResult(
        platformName,
        '搜索',
        result.slice(0, 3),
        'success',
        `找到 ${result.length} 条结果`
      )
      if (result[0].id) {
        testSongId.value = result[0].id
      }
      showMessage(`搜索成功，找到 ${result.length} 条结果`)
    } else {
      addResult(
        platformName,
        '搜索',
        null,
        'error',
        '未找到结果'
      )
      showMessage('未找到搜索结果', 'error')
    }
  } catch (error) {
    console.error('搜索失败:', error)
    addResult(
      platformName,
      '搜索',
      null,
      'error',
      '搜索失败',
      error.message
    )
    showMessage('搜索失败', 'error')
  }

  isLoading.value = false
}

const testSongDetail = async () => {
  if (!testSongId.value.trim()) {
    showMessage('请输入歌曲ID', 'error')
    return
  }

  isLoading.value = true
  const platform = selectedPlatform.value
  const platformName = platforms.find(p => p.value === platform).name

  try {
    const meting = new Meting(platform)
    const result = await meting.song(testSongId.value.trim())
    
    addResult(
      platformName,
      '歌曲详情',
      result,
      'success',
      '获取成功'
    )
    showMessage('歌曲详情获取成功')
  } catch (error) {
    console.error('获取歌曲详情失败:', error)
    addResult(
      platformName,
      '歌曲详情',
      null,
      'error',
      '获取失败',
      error.message
    )
    showMessage('获取歌曲详情失败', 'error')
  }

  isLoading.value = false
}

const testPlaylist = async () => {
  if (!testPlaylistId.value.trim()) {
    showMessage('请输入歌单ID', 'error')
    return
  }

  isLoading.value = true
  const platform = selectedPlatform.value
  const platformName = platforms.find(p => p.value === platform).name

  try {
    const meting = new Meting(platform)
    const result = await meting.playlist(testPlaylistId.value.trim())
    
    if (result && result.length > 0) {
      addResult(
        platformName,
        '歌单',
        result.slice(0, 5),
        'success',
        `获取 ${result.length} 首歌曲`
      )
      showMessage(`歌单获取成功，共 ${result.length} 首歌曲`)
    } else {
      addResult(
        platformName,
        '歌单',
        null,
        'error',
        '歌单为空'
      )
      showMessage('歌单为空', 'error')
    }
  } catch (error) {
    console.error('获取歌单失败:', error)
    addResult(
      platformName,
      '歌单',
      null,
      'error',
      '获取失败',
      error.message
    )
    showMessage('获取歌单失败', 'error')
  }

  isLoading.value = false
}

const testUrl = async () => {
  if (!testSongId.value.trim()) {
    showMessage('请输入歌曲ID', 'error')
    return
  }

  isLoading.value = true
  const platform = selectedPlatform.value
  const platformName = platforms.find(p => p.value === platform).name

  try {
    const meting = new Meting(platform)
    const result = await meting.url(testSongId.value.trim())
    
    addResult(
      platformName,
      '播放地址',
      result,
      'success',
      '获取成功'
    )
    showMessage('播放地址获取成功')
  } catch (error) {
    console.error('获取播放地址失败:', error)
    addResult(
      platformName,
      '播放地址',
      null,
      'error',
      '获取失败',
      error.message
    )
    showMessage('获取播放地址失败', 'error')
  }

  isLoading.value = false
}

const clearResults = () => {
  testResults.value = []
  showMessage('结果已清空')
}
</script>

<style scoped>
.test-container {
  background: white;
  border-radius: 16px;
  padding: 32px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  max-width: 1200px;
  margin: 0 auto;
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

.test-section {
  margin-bottom: 32px;
  padding: 24px;
  background: #f8f9fa;
  border-radius: 12px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-header h2 {
  font-size: 20px;
  color: #333;
  margin: 0;
}

.platform-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

.platform-btn {
  padding: 16px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  background: white;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.platform-btn:hover {
  border-color: #667eea;
  transform: translateY(-2px);
}

.platform-btn.active {
  border-color: #667eea;
  background: #f0f4ff;
}

.platform-icon {
  font-size: 32px;
}

.platform-name {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}

.search-controls {
  display: flex;
  gap: 12px;
}

.search-input {
  flex: 1;
  padding: 12px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.3s;
}

.search-input:focus {
  outline: none;
  border-color: #667eea;
}

.btn {
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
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
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-secondary {
  background: #667eea;
  color: white;
}

.btn-secondary:hover:not(:disabled) {
  background: #5568d3;
}

.btn-clear {
  background: #dc3545;
  color: white;
}

.btn-clear:hover {
  background: #c82333;
}

.api-tests {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.test-inputs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 16px;
}

.input-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.input-group label {
  font-weight: 600;
  color: #333;
  white-space: nowrap;
  min-width: 100px;
}

.test-input {
  flex: 1;
  padding: 10px 12px;
  border: 2px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 0.3s;
}

.test-input:focus {
  outline: none;
  border-color: #667eea;
}

.results-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.result-item {
  background: white;
  border-radius: 8px;
  padding: 16px;
  border-left: 4px solid #667eea;
}

.result-header {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.result-platform {
  padding: 4px 12px;
  background: #667eea;
  color: white;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}

.result-type {
  padding: 4px 12px;
  background: #f0f0f0;
  color: #333;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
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

.result-content {
  background: #f8f9fa;
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 12px;
  overflow-x: auto;
}

.result-content pre {
  margin: 0;
  font-size: 12px;
  color: #333;
  white-space: pre-wrap;
  word-wrap: break-word;
}

.result-error {
  padding: 12px;
  background: #fff3cd;
  border: 1px solid #ffc107;
  border-radius: 6px;
  color: #856404;
  font-size: 13px;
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

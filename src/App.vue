<template>
  <div id="app">
    <div class="nav-tabs">
      <button 
        @click="currentView = 'query'" 
        class="nav-tab"
        :class="{ active: currentView === 'query' }"
      >
        🎵 音乐查询
      </button>
      <button 
        @click="currentView = 'test'" 
        class="nav-tab"
        :class="{ active: currentView === 'test' }"
      >
        🧪 API 测试
      </button>
    </div>
    <MusicBatchQuery v-if="currentView === 'query'" />
    <MetingTest v-if="currentView === 'test'" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import MusicBatchQuery from './components/MusicBatchQuery.vue'
import MetingTest from './components/MetingTest.vue'

const currentView = ref('query')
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
</style>

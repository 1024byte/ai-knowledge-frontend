<template>
  <div class="prompt-template">
    <!-- 工具栏 -->
    <div class="toolbar">
      <div class="toolbar-left">
        <el-button :loading="loading" @click="fetchList">
          <el-icon :size="16"><Refresh /></el-icon>
          <span>刷新</span>
        </el-button>
      </div>
      <div class="toolbar-right">
        <el-button @click="openHistory">
          <el-icon :size="16"><Clock /></el-icon>
          <span>操作历史</span>
        </el-button>
      </div>
    </div>

    <!-- 空态 -->
    <div v-if="!loading && list.length === 0" class="empty-wrap">
      <el-empty description="暂无 Prompt 模板" :image-size="120" />
    </div>

    <!-- 分类折叠 -->
    <el-collapse v-else v-model="activeCategories" class="prompt-collapse">
      <el-collapse-item
        v-for="group in groupedList"
        :key="group.category"
        :name="group.category"
      >
        <template #title>
          <div class="collapse-title">
            <span class="collapse-title-name">{{ group.category }}</span>
            <span class="collapse-title-count">{{ group.items.length }} 项</span>
          </div>
        </template>

        <div class="template-grid">
          <div
            v-for="item in group.items"
            :key="item.templateId"
            class="template-card"
            @click="openVersions(item)"
          >
            <!-- 卡片头部 -->
            <div class="card-head">
              <div class="card-title-row">
                <span class="card-name">{{ item.name }}</span>
                <el-tag v-if="item.hasDraft" size="small" type="warning" effect="plain">
                  草稿 v{{ item.latestDraftVersionNo }}
                </el-tag>
              </div>
              <code class="card-key">{{ item.promptKey }}</code>
            </div>

            <!-- 状态区 -->
            <div class="card-status">
              <div class="status-item">
                <span class="status-label">生产版本</span>
                <span class="status-value" :class="{ 'fatal': item.appliedVersionNo == null }">
                  <template v-if="item.appliedVersionNo != null">v{{ item.appliedVersionNo }}</template>
                  <template v-else>⚠️ Java 兜底</template>
                </span>
              </div>
              <div class="status-item">
                <span class="status-label">更新时间</span>
                <span class="status-value muted">{{ formatTime(item.appliedAt) }}</span>
              </div>
            </div>

            <!-- 内容预览（第一行） -->
            <div class="card-preview">
              {{ item.appliedContentPreview || '—' }}
            </div>

            <!-- 描述 -->
            <div v-if="item.description" class="card-desc">
              {{ item.description }}
            </div>
          </div>
        </div>
      </el-collapse-item>
    </el-collapse>

    <!-- 版本历史 + 编辑抽屉 -->
    <el-drawer
      v-model="versionsVisible"
      :title="selectedTemplate ? `${selectedTemplate.name}（${selectedTemplate.promptKey}）` : 'Prompt 版本历史'"
      size="680px"
      class="versions-drawer"
    >
      <div v-if="selectedTemplate" class="drawer-content">
        <!-- 顶部状态条 -->
        <div class="versions-header">
          <div class="versions-status">
            生产：
            <el-tag size="small" :type="selectedTemplate.appliedVersionNo != null ? 'success' : 'danger'">
              {{ selectedTemplate.appliedVersionNo != null ? `v${selectedTemplate.appliedVersionNo}` : '未配置' }}
            </el-tag>
            <template v-if="selectedTemplate.hasDraft">
              <span class="versions-sep">|</span>
              最新草稿：
              <el-tag size="small" type="warning">v{{ selectedTemplate.latestDraftVersionNo }}</el-tag>
            </template>
          </div>
          <div class="versions-actions">
            <el-button :disabled="!isAdmin" type="primary" @click="openSaveDialog">
              <el-icon :size="14"><Plus /></el-icon>
              <span>新建草稿</span>
            </el-button>
            <el-button
              v-if="selectedTemplate.hasDraft && isAdmin"
              type="success"
              :loading="applying"
              @click="handleApply(selectedTemplate)"
            >
              <el-icon :size="14"><Check /></el-icon>
              <span>应用 v{{ selectedTemplate.latestDraftVersionNo }}</span>
            </el-button>
            <el-button
              v-if="selectedTemplate.appliedVersionNo != null && isAdmin"
              type="danger"
              plain
              :loading="rollingBack"
              @click="handleRollback(selectedTemplate)"
            >
              回退默认
            </el-button>
          </div>
        </div>

        <!-- 版本列表 -->
        <div v-loading="versionsLoading" class="versions-list">
          <div
            v-for="v in versions"
            :key="v.versionId"
            class="version-item"
            :class="{
              'is-applied': v.state === 'APPLIED',
              'is-selected': diffFrom?.versionId === v.versionId || diffTo?.versionId === v.versionId
            }"
            @click="selectVersionForDiff(v)"
          >
            <div class="version-head">
              <span class="version-no">v{{ v.versionNo }}</span>
              <el-tag
                v-if="v.state === 'APPLIED'"
                size="small"
                type="success"
                effect="dark"
              >生产</el-tag>
              <el-tag v-else size="small" type="warning" effect="plain">草稿</el-tag>
              <el-tag v-if="v.isDefault" size="small" type="info">默认</el-tag>
              <span class="version-meta">
                {{ v.createdByName || '系统' }} · {{ formatTime(v.createdAt) }}
              </span>
            </div>
            <div v-if="v.changeSummary" class="version-summary">{{ v.changeSummary }}</div>
            <el-collapse class="content-collapse">
              <el-collapse-item title="查看内容">
                <pre class="content-code">{{ v.content }}</pre>
              </el-collapse-item>
            </el-collapse>
          </div>
          <el-empty v-if="!versionsLoading && versions.length === 0" description="暂无版本" :image-size="80" />
        </div>

        <!-- Diff 面板 -->
        <div v-if="diffFrom && diffTo" class="diff-panel">
          <div class="diff-header">
            <span class="diff-title">Diff：v{{ diffFrom.versionNo }} → v{{ diffTo.versionNo }}</span>
            <el-button size="small" text @click="clearDiff">关闭 Diff</el-button>
          </div>
          <div class="diff-body">
            <div class="diff-col">
              <div class="diff-col-header">v{{ diffFrom.versionNo }}</div>
              <pre class="diff-pre">{{ diffFrom.content }}</pre>
            </div>
            <div class="diff-arrow">→</div>
            <div class="diff-col">
              <div class="diff-col-header">v{{ diffTo.versionNo }}</div>
              <pre class="diff-pre">{{ diffTo.content }}</pre>
            </div>
          </div>
        </div>
      </div>
    </el-drawer>

    <!-- 新建草稿对话框 -->
    <el-dialog
      v-model="saveDialogVisible"
      :title="`新建草稿 - ${selectedTemplate?.name}`"
      width="720px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <div class="save-tip">
        <el-icon :size="14"><InfoFilled /></el-icon>
        <span>保存后会生成新版本（自动 v+1），不影响当前生产。可在版本抽屉中点击「应用」使其生效。</span>
      </div>
      <el-form label-position="top">
        <el-form-item label="Prompt 内容">
          <el-input
            v-model="saveContent"
            type="textarea"
            :autosize="{ minRows: 10, maxRows: 24 }"
            placeholder="完整粘贴 Prompt 内容..."
          />
        </el-form-item>
        <el-form-item label="改动摘要（可选）">
          <el-input
            v-model="saveSummary"
            maxlength="120"
            show-word-limit
            placeholder="本次改了什么？方便将来回忆，如：调整引用编号规则"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="saveDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="saving" @click="handleSave">
            保存为新版本
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 操作历史抽屉 -->
    <el-drawer v-model="historyVisible" title="操作历史" size="640px">
      <el-table :data="historyList" v-loading="historyLoading">
        <el-table-column prop="templateKey" label="模板" min-width="140" />
        <el-table-column label="动作" width="120" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="actionTagType(row.action)">{{ actionText(row.action) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="版本变化" width="180">
          <template #default="{ row }">
            <span v-if="row.fromVersion == null && row.toVersion != null">v{{ row.toVersion }}</span>
            <span v-else-if="row.fromVersion != null && row.toVersion != null">v{{ row.fromVersion }} → v{{ row.toVersion }}</span>
            <span v-else>{{ row.summary || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="summary" label="说明" min-width="160" show-overflow-tooltip />
        <el-table-column prop="operatorName" label="操作人" width="110" />
        <el-table-column prop="operateTime" label="时间" width="170" />
      </el-table>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Clock, Check, InfoFilled, Plus, Refresh } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { promptApi } from '@/api/prompt'
import { useUserStore } from '@/stores/user'
import type { PromptItemVO, PromptVersionVO, PromptHistory, PromptHistoryAction } from '@/types/prompt'

const userStore = useUserStore()
const ADMIN_ROLES = ['OWNER', 'ADMIN']
const isAdmin = computed(() => {
  const role = (userStore.user?.role || '').toUpperCase()
  return ADMIN_ROLES.includes(role)
})

const list = ref<PromptItemVO[]>([])
const loading = ref(false)
const activeCategories = ref<string[]>([])
let categoriesInited = false

const groupedList = computed(() => {
  const map = new Map<string, PromptItemVO[]>()
  list.value.forEach(item => {
    const arr = map.get(item.category)
    if (arr) arr.push(item)
    else map.set(item.category, [item])
  })
  return Array.from(map, ([category, items]) => ({
    category,
    items: items.sort((a, b) => a.sortOrder - b.sortOrder)
  }))
})

const versionsVisible = ref(false)
const versionsLoading = ref(false)
const versions = ref<PromptVersionVO[]>([])
const selectedTemplate = ref<PromptItemVO | null>(null)

const diffFrom = ref<PromptVersionVO | null>(null)
const diffTo = ref<PromptVersionVO | null>(null)

const saveDialogVisible = ref(false)
const saveContent = ref('')
const saveSummary = ref('')
const saving = ref(false)

const applying = ref(false)
const rollingBack = ref(false)

const historyVisible = ref(false)
const historyList = ref<PromptHistory[]>([])
const historyLoading = ref(false)

// ==================== 工具 ====================

const formatTime = (iso: string | null | undefined) => {
  if (!iso) return '—'
  // 后端 LocalDateTime 格式化通常为 yyyy-MM-ddTHH:mm:ss，只取时分秒
  return iso.replace('T', ' ').slice(0, 16)
}

const actionText = (a: PromptHistoryAction) => {
  const map: Record<PromptHistoryAction, string> = {
    CREATE_VERSION: '新建版本',
    APPLY: '应用',
    ROLLBACK: '回退'
  }
  return map[a] || a
}

const actionTagType = (a: PromptHistoryAction) => {
  if (a === 'APPLY') return 'success'
  if (a === 'ROLLBACK') return 'danger'
  return 'info'
}

// ==================== 总览 ====================

const fetchList = async () => {
  loading.value = true
  try {
    list.value = await promptApi.getList()
    if (!categoriesInited && list.value.length > 0) {
      activeCategories.value = Array.from(new Set(list.value.map(i => i.category)))
      categoriesInited = true
    }
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

const openVersions = async (item: PromptItemVO) => {
  selectedTemplate.value = item
  versionsVisible.value = true
  await fetchVersions(item.promptKey)
  diffFrom.value = null
  diffTo.value = null
}

const fetchVersions = async (key: string) => {
  versionsLoading.value = true
  try {
    versions.value = await promptApi.getVersions(key)
  } catch {
    versions.value = []
  } finally {
    versionsLoading.value = false
  }
}

const selectVersionForDiff = (v: PromptVersionVO) => {
  // 第一次点 → 左；第二次点 → 右；同一点 → 取消
  if (!diffFrom.value) {
    diffFrom.value = v
  } else if (!diffTo.value) {
    if (diffFrom.value.versionId === v.versionId) {
      diffFrom.value = null
    } else {
      diffTo.value = v
    }
  } else {
    // 已经都选了，重新选 = 重置
    diffFrom.value = v
    diffTo.value = null
  }
}

const clearDiff = () => {
  diffFrom.value = null
  diffTo.value = null
}

// ==================== 新建草稿 ====================

const openSaveDialog = () => {
  // 初始化：如果有 APPLIED 版本，把它的内容复制过来当起点（常见操作：基于生产改）
  const applied = versions.value.find(v => v.state === 'APPLIED')
  saveContent.value = applied?.content || ''
  saveSummary.value = ''
  saveDialogVisible.value = true
}

const handleSave = async () => {
  if (!selectedTemplate.value) return
  if (!saveContent.value.trim()) {
    ElMessage.warning('Prompt 内容不能为空')
    return
  }
  saving.value = true
  try {
    await promptApi.save({
      templateKey: selectedTemplate.value.promptKey,
      content: saveContent.value,
      changeSummary: saveSummary.value.trim() || undefined
    })
    ElMessage.success('新版本已保存（状态：DRAFT）')
    saveDialogVisible.value = false
    // 刷新版本列表和总览
    await fetchVersions(selectedTemplate.value.promptKey)
    await fetchList()
  } finally {
    saving.value = false
  }
}

// ==================== 应用 ====================

const handleApply = async (item: PromptItemVO) => {
  try {
    await ElMessageBox.confirm(
      `确认将「${item.name}」最新草稿 v${item.latestDraftVersionNo} 应用为生产版本？`,
      '应用确认',
      { type: 'warning', confirmButtonText: '确认应用', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  applying.value = true
  try {
    await promptApi.apply({ templateKey: item.promptKey })
    ElMessage.success(`v${item.latestDraftVersionNo} 已应用为生产版本（运行时热生效，无需重启）`)
    await fetchVersions(item.promptKey)
    await fetchList()
  } finally {
    applying.value = false
  }
}

// ==================== 回退 ====================

const handleRollback = async (item: PromptItemVO) => {
  try {
    await ElMessageBox.confirm(
      `确认将「${item.name}」回退到默认版本？所有非默认版本将被删除。`,
      '回退确认',
      { type: 'warning', confirmButtonText: '确认回退', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  rollingBack.value = true
  try {
    await promptApi.rollback({ templateKey: item.promptKey })
    ElMessage.success('已回退到默认版本')
    await fetchVersions(item.promptKey)
    await fetchList()
  } finally {
    rollingBack.value = false
  }
}

// ==================== 历史 ====================

const openHistory = async () => {
  historyVisible.value = true
  await fetchHistory()
}

const fetchHistory = async () => {
  historyLoading.value = true
  try {
    historyList.value = await promptApi.history()
  } catch {
    historyList.value = []
  } finally {
    historyLoading.value = false
  }
}

onMounted(() => {
  fetchList()
})
</script>

<style scoped lang="scss">
.prompt-template {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.prompt-collapse {
  :deep(.el-collapse-item__header) {
    padding: 0 16px;
    font-size: 14px;
    background: #f8fafc;
  }
  :deep(.el-collapse-item__content) {
    padding: 12px 0 8px;
  }
}

.collapse-title {
  display: flex;
  align-items: center;
  gap: 10px;
  .collapse-title-name { font-weight: 600; color: #1e293b; }
  .collapse-title-count { font-size: 12px; color: #94a3b8; }
}

.template-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 12px;
  padding: 0 4px;
}

.template-card {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px 16px;
  background: #fff;
  cursor: pointer;
  transition: all 0.18s ease;
  display: flex;
  flex-direction: column;
  gap: 8px;

  &:hover {
    border-color: #6366f1;
    box-shadow: 0 2px 10px rgba(99, 102, 241, 0.08);
    transform: translateY(-1px);
  }

  .card-head {
    .card-title-row {
      display: flex;
      align-items: center;
      gap: 8px;
      .card-name {
        font-size: 15px;
        font-weight: 600;
        color: #1e293b;
      }
    }
    .card-key {
      font-size: 12px;
      color: #6366f1;
      background: #eef2ff;
      padding: 1px 8px;
      border-radius: 4px;
    }
  }

  .card-status {
    display: flex;
    gap: 16px;
    padding: 6px 0;
    border-top: 1px dashed #e2e8f0;
    border-bottom: 1px dashed #e2e8f0;
    .status-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
      .status-label { font-size: 11px; color: #94a3b8; }
      .status-value { font-size: 14px; font-weight: 600; color: #1e293b; }
      .status-value.muted { color: #94a3b8; font-weight: 400; font-size: 12px; }
      .status-value.fatal { color: #ef4444; font-weight: 600; font-size: 13px; }
    }
  }

  .card-preview {
    font-size: 12.5px;
    color: #475569;
    line-height: 1.5;
    max-height: 42px;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .card-desc {
    font-size: 12px;
    color: #94a3b8;
  }
}

.empty-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
}

/* ========== Drawer ========== */

.versions-drawer {
  :deep(.el-drawer__body) { padding: 0; overflow: hidden; }
}

.drawer-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.versions-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  gap: 12px;

  .versions-status {
    font-size: 13px;
    color: #475569;
    .versions-sep { margin: 0 8px; color: #cbd5e1; }
  }
  .versions-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
}

.versions-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.version-item {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px 14px;
  background: #fff;
  cursor: pointer;
  transition: all 0.15s;

  &:hover { border-color: #a5b4fc; }
  &.is-applied { border-color: #22c55e; background: #f0fdf4; }
  &.is-selected { border-color: #6366f1; box-shadow: 0 0 0 2px rgba(99,102,241,0.15); }

  .version-head {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 4px;
    .version-no { font-weight: 700; color: #1e293b; font-size: 14px; }
    .version-meta { margin-left: auto; font-size: 12px; color: #94a3b8; }
  }

  .version-summary {
    font-size: 12.5px;
    color: #475569;
    margin-bottom: 4px;
  }

  .content-collapse {
    :deep(.el-collapse-item__header) {
      padding: 0;
      font-size: 12px;
      height: 28px;
      color: #6366f1;
      background: transparent;
      border-bottom: none;
    }
    :deep(.el-collapse-item__content) { padding: 6px 0 0; }
  }

  .content-code {
    margin: 0;
    padding: 10px 12px;
    background: #1e293b;
    color: #e2e8f0;
    border-radius: 6px;
    font-size: 12px;
    line-height: 1.55;
    font-family: 'Fira Code', 'JetBrains Mono', Consolas, monospace;
    white-space: pre-wrap;
    max-height: 320px;
    overflow-y: auto;
  }
}

/* ========== Diff ========== */

.diff-panel {
  border-top: 2px solid #e2e8f0;
  background: #f8fafc;
  padding: 12px 16px;

  .diff-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
    .diff-title { font-weight: 600; color: #1e293b; font-size: 13px; }
  }
  .diff-body {
    display: flex;
    gap: 8px;
    align-items: stretch;
  }
  .diff-col {
    flex: 1;
    display: flex;
    flex-direction: column;
    .diff-col-header {
      font-size: 12px;
      font-weight: 600;
      color: #64748b;
      margin-bottom: 4px;
    }
    .diff-pre {
      margin: 0;
      padding: 8px 10px;
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      font-size: 11.5px;
      line-height: 1.5;
      white-space: pre-wrap;
      max-height: 200px;
      overflow: auto;
    }
  }
  .diff-arrow {
    align-self: center;
    font-size: 18px;
    color: #94a3b8;
    font-weight: 600;
  }
}

/* ========== 对话框 ========== */

.save-tip {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 10px 14px;
  background: #eef2ff;
  border: 1px solid #e0e7ff;
  border-radius: 6px;
  font-size: 12.5px;
  color: #4338ca;
  margin-bottom: 14px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>

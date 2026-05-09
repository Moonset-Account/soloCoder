import { $ } from '@builder.io/qwik';
import { mockService } from './mockService';
import type { Site, ProgressEntry, MediaItem, Feedback, ProgressStage, MediaStatus, FeedbackStatus, ProgressStatus } from '../generated/prisma';

export interface AppState {
  sites: Site[];
  currentSite: Site | null;
  currentSiteStages: ProgressStage[];
  currentSiteEntries: ProgressEntry[];
  currentSiteMedia: MediaItem[];
  currentSiteFeedbacks: Feedback[];
  currentEntry: ProgressEntry | null;
  currentMedia: MediaItem | null;
  currentFeedback: Feedback | null;
  selectedMedia: MediaItem[];
  viewMode: 'internal' | 'external';
  currentUser: { id: string; role: 'INTERNAL' | 'EXTERNAL'; name: string } | null;
  isLoading: boolean;
  error: string | null;
}

export const createInitialState = (): AppState => ({
  sites: [],
  currentSite: null,
  currentSiteStages: [],
  currentSiteEntries: [],
  currentSiteMedia: [],
  currentSiteFeedbacks: [],
  currentEntry: null,
  currentMedia: null,
  currentFeedback: null,
  selectedMedia: [],
  viewMode: 'internal',
  currentUser: { id: 'user-1', role: 'INTERNAL', name: '张经理' },
  isLoading: false,
  error: null,
});

export const loadSites = $(async (state: AppState) => {
  state.isLoading = true;
  state.error = null;
  try {
    await new Promise(r => setTimeout(r, 300));
    state.sites = mockService.getSites();
  } catch (e: any) {
    state.error = e.message || '加载工地列表失败';
  } finally {
    state.isLoading = false;
  }
});

export const loadSite = $(async (state: AppState, siteId: string) => {
  state.isLoading = true;
  state.error = null;
  try {
    await new Promise(r => setTimeout(r, 300));
    const site = mockService.getSite(siteId);
    if (site) {
      state.currentSite = site;
      state.currentSiteStages = mockService.getStages(siteId);
      state.currentSiteEntries = mockService.getEntries(siteId);
      state.currentSiteMedia = mockService.getMediaList(siteId);
      state.currentSiteFeedbacks = mockService.getFeedbacks(siteId);
    }
  } catch (e: any) {
    state.error = e.message || '加载工地详情失败';
  } finally {
    state.isLoading = false;
  }
});

export const loadSiteStages = $(async (state: AppState, siteId: string) => {
  try {
    await new Promise(r => setTimeout(r, 100));
    state.currentSiteStages = mockService.getStages(siteId);
  } catch (e: any) {
    state.error = e.message || '加载阶段失败';
  }
});

export const loadSiteEntries = $(async (state: AppState, siteId: string) => {
  try {
    await new Promise(r => setTimeout(r, 100));
    state.currentSiteEntries = mockService.getEntries(siteId);
  } catch (e: any) {
    state.error = e.message || '加载进度失败';
  }
});

export const loadSiteMedia = $(async (state: AppState, siteId: string) => {
  try {
    await new Promise(r => setTimeout(r, 100));
    state.currentSiteMedia = mockService.getMediaList(siteId);
  } catch (e: any) {
    state.error = e.message || '加载素材失败';
  }
});

export const loadSiteFeedbacks = $(async (state: AppState, siteId: string) => {
  try {
    await new Promise(r => setTimeout(r, 100));
    state.currentSiteFeedbacks = mockService.getFeedbacks(siteId);
  } catch (e: any) {
    state.error = e.message || '加载反馈失败';
  }
});

export const loadEntry = $(async (state: AppState, entryId: string) => {
  state.isLoading = true;
  state.error = null;
  try {
    await new Promise(r => setTimeout(r, 200));
    state.currentEntry = mockService.getEntry(entryId) || null;
  } catch (e: any) {
    state.error = e.message || '加载进度条目失败';
  } finally {
    state.isLoading = false;
  }
});

export const loadMedia = $(async (state: AppState, mediaId: string) => {
  state.isLoading = true;
  state.error = null;
  try {
    await new Promise(r => setTimeout(r, 200));
    state.currentMedia = mockService.getMedia(mediaId) || null;
  } catch (e: any) {
    state.error = e.message || '加载素材失败';
  } finally {
    state.isLoading = false;
  }
});

export const loadFeedback = $(async (state: AppState, feedbackId: string) => {
  state.isLoading = true;
  state.error = null;
  try {
    await new Promise(r => setTimeout(r, 200));
    state.currentFeedback = mockService.getFeedback(feedbackId) || null;
  } catch (e: any) {
    state.error = e.message || '加载反馈失败';
  } finally {
    state.isLoading = false;
  }
});

export const getMediaVersions = (state: AppState, mediaId: string) => {
  return mockService.getMediaVersions(mediaId);
};

export const createEntry = $(async (state: AppState, siteId: string, data: any) => {
  try {
    await new Promise(r => setTimeout(r, 300));
    const entry = mockService.createEntry({
      ...data,
      siteId,
      userId: state.currentUser?.id || 'user-1',
    });
    if (entry) {
      state.currentSiteEntries = mockService.getEntries(siteId);
    }
    return entry;
  } catch (e: any) {
    state.error = e.message || '创建进度条目失败';
    return null;
  }
});

export const updateEntry = $(async (state: AppState, entryId: string, data: any) => {
  try {
    await new Promise(r => setTimeout(r, 300));
    const entry = mockService.updateEntry(entryId, data);
    if (entry && state.currentSite) {
      state.currentSiteEntries = mockService.getEntries(state.currentSite.id);
      if (state.currentEntry?.id === entryId) {
        state.currentEntry = entry;
      }
    }
    return entry;
  } catch (e: any) {
    state.error = e.message || '更新进度条目失败';
    return null;
  }
});

export const createMedia = $(async (state: AppState, siteId: string, data: any) => {
  try {
    await new Promise(r => setTimeout(r, 300));
    const media = mockService.createMedia({
      ...data,
      siteId,
      userId: state.currentUser?.id || 'user-1',
    });
    if (media) {
      state.currentSiteMedia = mockService.getMediaList(siteId);
    }
    return media;
  } catch (e: any) {
    state.error = e.message || '创建素材失败';
    return null;
  }
});

export const updateMedia = $(async (state: AppState, mediaId: string, data: any) => {
  try {
    await new Promise(r => setTimeout(r, 300));
    const media = mockService.updateMedia(mediaId, data);
    if (media && state.currentSite) {
      state.currentSiteMedia = mockService.getMediaList(state.currentSite.id);
      if (state.currentMedia?.id === mediaId) {
        state.currentMedia = media;
      }
    }
    return media;
  } catch (e: any) {
    state.error = e.message || '更新素材失败';
    return null;
  }
});

export const createMediaVersion = $(async (state: AppState, mediaId: string, data: any) => {
  try {
    await new Promise(r => setTimeout(r, 300));
    const media = mockService.createMediaVersion(mediaId, {
      ...data,
      userId: state.currentUser?.id || 'user-1',
    });
    if (media && state.currentSite) {
      state.currentSiteMedia = mockService.getMediaList(state.currentSite.id);
      state.currentMedia = media;
    }
    return media;
  } catch (e: any) {
    state.error = e.message || '创建素材版本失败';
    return null;
  }
});

export const updateMediaStatus = $(async (state: AppState, mediaId: string, status: MediaStatus) => {
  try {
    await new Promise(r => setTimeout(r, 300));
    const media = mockService.updateMedia(mediaId, { status });
    if (media && state.currentSite) {
      state.currentSiteMedia = mockService.getMediaList(state.currentSite.id);
      if (state.currentMedia?.id === mediaId) {
        state.currentMedia = media;
      }
    }
    return media;
  } catch (e: any) {
    state.error = e.message || '更新素材状态失败';
    return null;
  }
});

export const createFeedback = $(async (state: AppState, siteId: string, data: any) => {
  try {
    await new Promise(r => setTimeout(r, 300));
    const feedback = mockService.createFeedback({
      ...data,
      siteId,
      userId: state.currentUser?.id || 'user-1',
    });
    if (feedback) {
      state.currentSiteFeedbacks = mockService.getFeedbacks(siteId);
    }
    return feedback;
  } catch (e: any) {
    state.error = e.message || '创建反馈失败';
    return null;
  }
});

export const updateFeedback = $(async (state: AppState, feedbackId: string, data: any) => {
  try {
    await new Promise(r => setTimeout(r, 300));
    const feedback = mockService.updateFeedback(feedbackId, data);
    if (feedback && state.currentSite) {
      state.currentSiteFeedbacks = mockService.getFeedbacks(state.currentSite.id);
      if (state.currentFeedback?.id === feedbackId) {
        state.currentFeedback = feedback;
      }
    }
    return feedback;
  } catch (e: any) {
    state.error = e.message || '更新反馈失败';
    return null;
  }
});

export const toggleMediaSelection = (state: AppState, media: MediaItem) => {
  const index = state.selectedMedia.findIndex(m => m.id === media.id);
  if (index >= 0) {
    state.selectedMedia.splice(index, 1);
  } else {
    state.selectedMedia.push(media);
  }
};

export const clearMediaSelection = (state: AppState) => {
  state.selectedMedia = [];
};

export const setViewMode = (state: AppState, mode: 'internal' | 'external') => {
  state.viewMode = mode;
};

export const setCurrentUser = (state: AppState, user: { id: string; role: 'INTERNAL' | 'EXTERNAL'; name: string } | null) => {
  state.currentUser = user;
  state.viewMode = user?.role === 'INTERNAL' ? 'internal' : 'external';
};

export const refreshSite = $(async (state: AppState, siteId: string) => {
  await loadSite(state, siteId);
});

export const clearError = (state: AppState) => {
  state.error = null;
};

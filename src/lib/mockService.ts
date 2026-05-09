import type { MediaStatus, FeedbackStatus } from '../generated/prisma';
import { mockUsers, mockSites, mockStages, mockEntries, mockMedia, mockFeedbacks } from './mockData';

let users = [...mockUsers];
let sites = [...mockSites];
let stages = [...mockStages];
let entries = [...mockEntries];
let media = [...mockMedia];
let feedbacks = [...mockFeedbacks];

const generateId = () => `id-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

export const mockService = {
  getUsers: () => users,
  getUser: (id: string) => users.find(u => u.id === id),
  
  getSites: () => sites,
  getSite: (id: string) => sites.find(s => s.id === id),
  createSite: (data: any) => {
    const newSite = { ...data, id: generateId(), createdAt: new Date(), updatedAt: new Date() };
    sites.push(newSite);
    return newSite;
  },
  updateSite: (id: string, data: any) => {
    const index = sites.findIndex(s => s.id === id);
    if (index !== -1) {
      sites[index] = { ...sites[index], ...data, updatedAt: new Date() };
      return sites[index];
    }
    return null;
  },
  
  getStages: (siteId?: string) => siteId ? stages.filter(s => s.siteId === siteId) : stages,
  getStage: (id: string) => stages.find(s => s.id === id),
  
  getEntries: (siteId?: string, stageId?: string) => {
    let result = entries;
    if (siteId) result = result.filter(e => e.siteId === siteId);
    if (stageId) result = result.filter(e => e.stageId === stageId);
    return result.sort((a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime());
  },
  getEntry: (id: string) => entries.find(e => e.id === id),
  createEntry: (data: any) => {
    const newEntry = { ...data, id: generateId(), createdAt: new Date(), updatedAt: new Date() };
    entries.push(newEntry);
    return newEntry;
  },
  updateEntry: (id: string, data: any) => {
    const index = entries.findIndex(e => e.id === id);
    if (index !== -1) {
      entries[index] = { ...entries[index], ...data, updatedAt: new Date() };
      return entries[index];
    }
    return null;
  },
  
  getMediaList: (siteId?: string, entryId?: string, includeVersions = false) => {
    let result = media;
    if (siteId) result = result.filter(m => m.siteId === siteId);
    if (entryId) result = result.filter(m => m.entryId === entryId);
    if (!includeVersions) result = result.filter(m => m.isLatest);
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },
  getMediaByStatus: (siteId: string, status: MediaStatus) => {
    return media.filter(m => m.siteId === siteId && m.status === status && m.isLatest);
  },
  getMediaVersions: (mediaId: string) => {
    const item = media.find(m => m.id === mediaId);
    if (!item) return [];
    const versions: any[] = [];
    let current: any = item;
    while (current) {
      versions.push(current);
      current = media.find(m => m.id === current.parentId);
    }
    return versions.reverse();
  },
  getMedia: (id: string) => media.find(m => m.id === id),
  createMedia: (data: any) => {
    if (data.parentId) {
      const parent = media.find(m => m.id === data.parentId);
      if (parent) {
        media = media.map(m => 
          m.id === parent.id ? { ...m, isLatest: false, updatedAt: new Date() } : m
        );
      }
    }
    const newMedia = { ...data, id: generateId(), versionNumber: data.versionNumber || 1, isLatest: true, createdAt: new Date(), updatedAt: new Date() };
    media.push(newMedia);
    return newMedia;
  },
  updateMedia: (id: string, data: any) => {
    const index = media.findIndex(m => m.id === id);
    if (index !== -1) {
      media[index] = { ...media[index], ...data, updatedAt: new Date() };
      return media[index];
    }
    return null;
  },
  createMediaVersion: (parentId: string, data: any) => {
    const parent = media.find(m => m.id === parentId);
    if (!parent) return null;
    media = media.map(m => 
      m.id === parentId ? { ...m, isLatest: false, updatedAt: new Date() } : m
    );
    const newVersion = {
      ...parent,
      ...data,
      id: generateId(),
      parentId: parentId,
      versionNumber: parent.versionNumber + 1,
      isLatest: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    media.push(newVersion);
    return newVersion;
  },
  
  getFeedbacks: (siteId?: string, entryId?: string, status?: FeedbackStatus) => {
    let result = feedbacks;
    if (siteId) result = result.filter(f => f.siteId === siteId);
    if (entryId) result = result.filter(f => f.entryId === entryId);
    if (status) result = result.filter(f => f.status === status);
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },
  getFeedback: (id: string) => feedbacks.find(f => f.id === id),
  createFeedback: (data: any) => {
    const newFeedback = { ...data, id: generateId(), createdAt: new Date(), updatedAt: new Date() };
    feedbacks.push(newFeedback);
    return newFeedback;
  },
  updateFeedback: (id: string, data: any) => {
    const index = feedbacks.findIndex(f => f.id === id);
    if (index !== -1) {
      feedbacks[index] = { ...feedbacks[index], ...data, updatedAt: new Date() };
      if (data.response) {
        feedbacks[index].responseDate = new Date();
      }
      return feedbacks[index];
    }
    return null;
  },
};

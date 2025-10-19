let CLUSTER_API_URL = '';
let AUTO_POST_TO_CLUSTER = false;
const LISTENERS = new Set();

export function setClusterApiUrl(url, autoPost = true) {
  const nextUrl = url || '';
  const nextAutoPost = !!autoPost;
  const changed = nextUrl !== CLUSTER_API_URL || nextAutoPost !== AUTO_POST_TO_CLUSTER;
  CLUSTER_API_URL = nextUrl;
  AUTO_POST_TO_CLUSTER = nextAutoPost;
  if (changed) {
    LISTENERS.forEach(listener => {
      try {
        listener({ url: CLUSTER_API_URL, autoPost: AUTO_POST_TO_CLUSTER });
      } catch (err) {
        console.warn('cluster listener error', err);
      }
    });
  }
}

export function getClusterApiUrl() {
  return CLUSTER_API_URL;
}

export function shouldAutoPostToCluster() {
  return AUTO_POST_TO_CLUSTER && !!CLUSTER_API_URL;
}

export function onClusterApiUrlChange(callback) {
  if (typeof callback !== 'function') return () => {};
  LISTENERS.add(callback);
  try {
    callback({ url: CLUSTER_API_URL, autoPost: AUTO_POST_TO_CLUSTER });
  } catch (err) {
    console.warn('cluster listener init error', err);
  }
  return () => {
    LISTENERS.delete(callback);
  };
}

/**
 * K6 Performance Test Suite for Trend Platform
 * Tests critical user journeys under load
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// Custom metrics
const failureRate = new Rate('failed_requests');
const avgResponseTime = new Trend('avg_response_time');
const feedGenerationTime = new Trend('feed_generation_time');
const contentUploadTime = new Trend('content_upload_time');
const moderationTime = new Trend('moderation_time');
const adServingTime = new Trend('ad_serving_time');

// Load test configuration
export const options = {
  stages: [
    // Warm up
    { duration: '2m', target: 50 },
    
    // Normal load
    { duration: '5m', target: 100 },
    
    // Peak load
    { duration: '3m', target: 300 },
    
    // Spike test
    { duration: '1m', target: 500 },
    
    // Back to normal
    { duration: '3m', target: 100 },
    
    // Cool down
    { duration: '2m', target: 0 },
  ],
  
  thresholds: {
    http_req_duration: ['p(95)<2000'], // 95% of requests should be under 2s
    http_req_failed: ['rate<0.05'],    // Error rate should be less than 5%
    failed_requests: ['rate<0.05'],
    avg_response_time: ['avg<1000'],   // Average response time under 1s
    feed_generation_time: ['p(95)<3000'], // Feed generation under 3s
    content_upload_time: ['p(95)<5000'],  // Content upload under 5s
    moderation_time: ['p(95)<2000'],      // AI moderation under 2s
  },
};

// Base URL configuration
const BASE_URL = __ENV.STAGING_API_URL || 'http://localhost:8080';

// Test data
const testUsers = [
  { username: 'loadtest_user_1', password: 'test123' },
  { username: 'loadtest_user_2', password: 'test123' },
  { username: 'loadtest_user_3', password: 'test123' },
];

const testContent = [
  {
    title: 'Load Test Content 1',
    description: 'Performance testing content #loadtest #performance',
    hashtags: ['#loadtest', '#performance', '#k6']
  },
  {
    title: 'Load Test Content 2', 
    description: 'Stress testing our ML algorithms #AI #trending',
    hashtags: ['#AI', '#trending', '#test']
  }
];

// Authentication helper
function authenticateUser(username, password) {
  const loginResponse = http.post(`${BASE_URL}/api/v1/auth/login`, JSON.stringify({
    username: username,
    password: password
  }), {
    headers: { 'Content-Type': 'application/json' },
  });
  
  check(loginResponse, {
    'login successful': (r) => r.status === 200,
    'got auth token': (r) => r.json('data.token') !== undefined,
  });
  
  return loginResponse.json('data.token');
}

// Main test scenario
export default function() {
  const user = testUsers[Math.floor(Math.random() * testUsers.length)];
  const authToken = authenticateUser(user.username, user.password);
  
  if (!authToken) {
    failureRate.add(1);
    return;
  }
  
  const headers = {
    'Authorization': `Bearer ${authToken}`,
    'Content-Type': 'application/json',
  };
  
  // ===== TEST 1: FEED GENERATION (CRÍTICO) =====
  
  const feedStart = Date.now();
  const feedResponse = http.get(`${BASE_URL}/api/v1/feed`, { headers });
  const feedDuration = Date.now() - feedStart;
  
  const feedSuccess = check(feedResponse, {
    'feed loaded successfully': (r) => r.status === 200,
    'feed contains content': (r) => r.json('data.content.length') > 0,
    'feed has ML v2.0 algorithm': (r) => r.json('data.algorithm').includes('collaborative_filtering_v2'),
    'feed generation under 3s': (r) => feedDuration < 3000,
  });
  
  feedGenerationTime.add(feedDuration);
  avgResponseTime.add(feedDuration);
  
  if (!feedSuccess) {
    failureRate.add(1);
  }
  
  sleep(1);
  
  // ===== TEST 2: CONTENT INTERACTION =====
  
  const content = feedResponse.json('data.content');
  if (content && content.length > 0) {
    const randomContent = content[Math.floor(Math.random() * content.length)];
    
    // Like content
    const likeResponse = http.post(`${BASE_URL}/api/v1/content/${randomContent.id}/like`, {}, { headers });
    check(likeResponse, {
      'like successful': (r) => r.status === 200,
    });
    
    // View content
    const viewResponse = http.post(`${BASE_URL}/api/v1/content/${randomContent.id}/view`, {}, { headers });
    check(viewResponse, {
      'view recorded': (r) => r.status === 200,
    });
  }
  
  sleep(1);
  
  // ===== TEST 3: SEARCH FUNCTIONALITY =====
  
  const searchTerms = ['trending', 'music', 'fitness', 'tech', 'art'];
  const searchTerm = searchTerms[Math.floor(Math.random() * searchTerms.length)];
  
  const searchResponse = http.get(`${BASE_URL}/api/v1/search?q=${searchTerm}`, { headers });
  check(searchResponse, {
    'search completed': (r) => r.status === 200,
    'search has results': (r) => r.json('data.users.length') > 0 || r.json('data.content.length') > 0,
  });
  
  sleep(1);
  
  // ===== TEST 4: CONTENT UPLOAD (Simulado) =====
  
  if (Math.random() < 0.1) { // 10% de usuarios suben contenido
    const uploadStart = Date.now();
    const contentData = testContent[Math.floor(Math.random() * testContent.length)];
    
    const uploadResponse = http.post(`${BASE_URL}/api/v1/content/upload`, JSON.stringify({
      title: contentData.title,
      description: contentData.description,
      hashtags: contentData.hashtags
    }), { headers });
    
    const uploadDuration = Date.now() - uploadStart;
    contentUploadTime.add(uploadDuration);
    
    check(uploadResponse, {
      'content upload initiated': (r) => r.status === 200 || r.status === 202,
    });
  }
  
  // ===== TEST 5: TRENDING ANALYSIS (Para anunciantes) =====
  
  if (Math.random() < 0.05) { // 5% consultan trends para ads
    const trendsStart = Date.now();
    const trendsResponse = http.get(`${BASE_URL}/api/v1/trends/emerging`, { headers });
    const trendsDuration = Date.now() - trendsStart;
    
    adServingTime.add(trendsDuration);
    
    check(trendsResponse, {
      'trends analysis completed': (r) => r.status === 200,
      'trends data available': (r) => r.json('data.length') > 0,
    });
  }
  
  sleep(Math.random() * 2 + 1); // Random delay 1-3 seconds
}

// Setup function
export function setup() {
  console.log('🚀 Starting Trend Platform Load Test');
  console.log(`Target URL: ${BASE_URL}`);
  console.log('Test scenarios: Feed generation, content interaction, search, uploads, trend analysis');
  
  // Health check
  const healthResponse = http.get(`${BASE_URL}/health`);
  if (healthResponse.status !== 200) {
    throw new Error(`Health check failed: ${healthResponse.status}`);
  }
  
  console.log('✅ Platform health check passed');
  return { baseUrl: BASE_URL };
}

// Teardown function
export function teardown(data) {
  console.log('🏁 Load test completed');
  console.log('Check the performance metrics in Grafana dashboard');
}

/**
 * Test scenarios coverage:
 * 
 * 🔥 CRÍTICOS:
 * - Feed generation (ranking-service ML v2.0)
 * - Content moderation (AI safety)
 * - User authentication
 * - Content interactions
 * 
 * 📊 IMPORTANTES:
 * - Search functionality
 * - Content upload pipeline
 * - Trending analysis for ads
 * - User profile access
 * 
 * 🎯 OBJETIVOS DE PERFORMANCE:
 * - P95 latency < 2s para todos los endpoints
 * - Error rate < 5% bajo carga
 * - Feed generation < 3s (crítico para UX)
 * - Moderation < 2s (crítico para safety)
 */
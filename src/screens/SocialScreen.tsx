// ============================================
// SOCIAL SCREEN
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSocialStore } from '../stores/socialStore';
import { useAuthStore } from '../stores/authStore';
import ActivityFeed from '../components/ActivityFeed';
import './SocialScreen.css';

export const SocialScreen: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const {
    friends,
    friendRequests,
    sentRequests,
    fetchFriends,
    fetchFriendRequests,
    fetchSentRequests,
    fetchActivityFeed,
    sendFriendRequest,
    acceptFriendRequest,
    declineFriendRequest,
    removeFriend,
    searchUsers,
  } = useSocialStore();

  const [activeTab, setActiveTab] = useState<'friends' | 'requests' | 'feed'>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showSearch, setShowSearch] = useState(false);

  useEffect(() => {
    fetchFriends();
    fetchFriendRequests();
    fetchSentRequests();
    fetchActivityFeed();
  }, [fetchFriends, fetchFriendRequests, fetchSentRequests, fetchActivityFeed]);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length >= 2) {
      const results = await searchUsers(query);
      setSearchResults(results.filter(r => r.id !== user?.id));
    } else {
      setSearchResults([]);
    }
  };

  return (
    <div className="social-screen screen">
      {/* Header */}
      <header className="screen-header">
        <div>
          <h1 className="screen-title">{t('social.title')}</h1>
          <p className="screen-subtitle">{t('social.subtitle')}</p>
        </div>
        <button className="icon-btn" onClick={() => setShowSearch(true)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
        </button>
      </header>

      {/* Tab Navigation */}
      <div className="tab-nav">
        <button className={`tab-btn ${activeTab === 'friends' ? 'active' : ''}`} onClick={() => setActiveTab('friends')}>
          {t('social.friends')} <span className="tab-count">{friends.length}</span>
        </button>
        <button className={`tab-btn ${activeTab === 'requests' ? 'active' : ''}`} onClick={() => setActiveTab('requests')}>
          {t('social.requests')} <span className="tab-count">{friendRequests.length}</span>
        </button>
        <button className={`tab-btn ${activeTab === 'feed' ? 'active' : ''}`} onClick={() => setActiveTab('feed')}>
          {t('social.activityFeed')}
        </button>
      </div>

      {/* Friends Tab */}
      {activeTab === 'friends' && (
        <section className="section">
          {friends.length > 0 ? (
            <div className="friends-list">
              {friends.map(friend => {
                const f = friend.friend;
                return (
                  <div key={friend.id} className="friend-item">
                    <div className="friend-avatar">
                      {f?.avatar_url ? (
                        <img src={f.avatar_url} alt={f.full_name || f.email} />
                      ) : (
                        <span>{(f?.full_name || f?.email || '?').charAt(0).toUpperCase()}</span>
                      )}
                      {f?.is_online && <span className="online-indicator"></span>}
                    </div>
                    <div className="friend-info">
                      <h3 className="friend-name">{f?.full_name || f?.email || 'Unknown'}</h3>
                      <p className="friend-stats">
                        {f?.workout_count || 0} {t('common.workouts')} · {f?.total_volume_kg || 0} kg
                      </p>
                    </div>
                    <button className="icon-btn danger" onClick={() => removeFriend(friend.friend_id)}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                      </svg>
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
              <h3>{t('social.noFriends')}</h3>
              <p>{t('social.noFriendsDesc')}</p>
            </div>
          )}
        </section>
      )}

      {/* Requests Tab */}
      {activeTab === 'requests' && (
        <section className="section">
          {/* Received Requests */}
          {friendRequests.length > 0 && (
            <div>
              <h3 className="subsection-title">{t('social.receivedRequests')}</h3>
              <div className="requests-list">
                {friendRequests.map(request => {
                  const requester = request.requester;
                  return (
                    <div key={request.id} className="request-item">
                      <div className="friend-avatar">
                        {requester?.avatar_url ? (
                          <img src={requester.avatar_url} alt={requester.full_name || requester.email} />
                        ) : (
                          <span>{(requester?.full_name || requester?.email || '?').charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="friend-info">
                        <h3 className="friend-name">{requester?.full_name || requester?.email || 'Unknown'}</h3>
                        <p className="friend-stats">{t('social.wantsToConnect')}</p>
                      </div>
                      <div className="request-actions">
                        <button className="btn btn-primary btn-sm" onClick={() => acceptFriendRequest(request.id)}>
                          {t('social.accept')}
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => declineFriendRequest(request.id)}>
                          {t('social.decline')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sent Requests */}
          {sentRequests.length > 0 && (
            <div style={{ marginTop: 'var(--space-6)' }}>
              <h3 className="subsection-title">{t('social.sentRequests')}</h3>
              <div className="requests-list">
                {sentRequests.map(request => {
                  const friend = request.friend;
                  return (
                    <div key={request.id} className="request-item">
                      <div className="friend-avatar">
                        {friend?.avatar_url ? (
                          <img src={friend.avatar_url} alt={friend.full_name || friend.email} />
                        ) : (
                          <span>{(friend?.full_name || friend?.email || '?').charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="friend-info">
                        <h3 className="friend-name">{friend?.full_name || friend?.email || 'Unknown'}</h3>
                        <p className="friend-stats">{t('social.requestSent')}</p>
                      </div>
                      <span className="request-status pending">{t('social.pending')}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {friendRequests.length === 0 && sentRequests.length === 0 && (
            <div className="empty-state">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
              <h3>{t('social.noRequests')}</h3>
              <p>{t('social.noRequestsDesc')}</p>
            </div>
          )}
        </section>
      )}

      {/* Feed Tab */}
      {activeTab === 'feed' && (
        <section className="section">
          <ActivityFeed limit={20} />
        </section>
      )}

      {/* Search Modal */}
      {showSearch && (
        <div className="modal-overlay" onClick={() => setShowSearch(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{t('social.findFriends')}</h2>
              <button className="modal-close" onClick={() => setShowSearch(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <input
                  type="text"
                  className="form-input"
                  placeholder={t('social.searchPlaceholder')}
                  value={searchQuery}
                  onChange={e => handleSearch(e.target.value)}
                  autoFocus
                />
              </div>
              {searchResults.length > 0 && (
                <div className="search-results">
                  {searchResults.map(result => {
                    const isFriend = friends.some(f => f.friend_id === result.id);
                    const isSent = sentRequests.some(r => r.friend_id === result.id);
                    return (
                      <div key={result.id} className="search-result-item">
                        <div className="friend-avatar">
                          {result.avatar_url ? (
                            <img src={result.avatar_url} alt={result.full_name || result.email} />
                          ) : (
                            <span>{(result.full_name || result.email).charAt(0).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="friend-info">
                          <h3 className="friend-name">{result.full_name || result.email}</h3>
                        </div>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => sendFriendRequest(result.id)}
                          disabled={isFriend || isSent}
                        >
                          {isFriend ? t('social.alreadyFriends') :
                            isSent ? t('social.requestSent') :
                            t('social.addFriend')}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
              {searchQuery.length >= 2 && searchResults.length === 0 && (
                <p className="search-empty">{t('social.noUsersFound')}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SocialScreen;
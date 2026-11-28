from django.urls import path
from history.views import (
    WatchHistoryListView,
    WatchHistoryDetailView,
    WatchHistoryClearView,
    ListeningHistoryListView,
    RoomSessionHistoryListView,
)

urlpatterns = [
    path('history/watch/', WatchHistoryListView.as_view(), name='history-watch'),
    path('history/watch', WatchHistoryListView.as_view()),
    path('history/watch/<uuid:item_id>/', WatchHistoryDetailView.as_view(), name='history-watch-detail'),
    path('history/watch/<uuid:item_id>', WatchHistoryDetailView.as_view()),
    path('history/watch/clear/', WatchHistoryClearView.as_view(), name='history-watch-clear'),
    path('history/watch/clear', WatchHistoryClearView.as_view()),
    path('history/listening/', ListeningHistoryListView.as_view(), name='history-listening'),
    path('history/listening', ListeningHistoryListView.as_view()),
    path('history/rooms/', RoomSessionHistoryListView.as_view(), name='history-rooms'),
    path('history/rooms', RoomSessionHistoryListView.as_view()),
]

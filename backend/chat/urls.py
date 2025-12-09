from django.urls import path, include
from .views import * 

urlpatterns = [

    path('me/', CurrentUserView.as_view(), name='current-user'),

    path('channels/', ChannelListCreateView.as_view(), name='channel-list'),

    path('channels/<int:pk>/', ChannelRetrieveUpdateDestroyView.as_view(), name='channel-detail'),

    path('messages/', MessageListCreateView.as_view(), name='message-list'),

    path('messages/<int:pk>/', MessageRetrieveUpdateDestroyView.as_view(), name='message-detail'),

    path('channels/<int:pk>/members/', ChannelAddMemberView.as_view(), name='channel-add-member'),
]

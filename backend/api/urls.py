from django.urls import path 
from .views import *

urlpatterns = [
    path("me/", CurrentUserView.as_view(), name="current-user"),
    path("projects/", ProjectCreateListView.as_view(), name='project-list-create'),
    path("project/<int:pk>/", ProjectRetrieveUpdateDestroyView.as_view(), name='project-retrieve-update-delete'),

    path("project/<int:project_id>/tasks/", TaskCreateListView.as_view(), name='task-list-create'),
    path("project/<int:project_id>/tasks/<int:pk>/", TaskRetrieveUpdateDestroyView.as_view(), name='task-retrieve-update-destroy'),

    path("project/<int:project_id>/contributors/", ContributorListCreateView.as_view(), name='contributor-list-create'),
    path("project/<int:project_id>/contributors/<int:pk>/", ContributorRetrieveUpdateDestroyView.as_view(), name='contributor-retrieve-update-destroy'),

    path("project/<int:project_id>/tasks/<int:task_id>/comments/", CommentListCreateView.as_view(), name='comment-list-create'),
    path("activity/recent-comments/", RecentCommentsView.as_view(), name='recent-comments'),

    path('notifications/', NotificationListView.as_view(), name='notification-list'),
    path('notifications/<int:pk>/read/', MarkNotificationReadView.as_view(), name='notification-read'),

    path('dashboard-stats/', DashboardStatsView.as_view(), name='dashboard-stats'),

    path('password-reset/', PasswordResetRequestView.as_view(), name='password-reset-request'),
    path('password-reset-confirm/<uidb64>/<token>/', PasswordResetConfirmView.as_view(), name='password-reset-confirm'),

    path('user/change-password/', ChangePasswordView.as_view(), name='change-password'),
    path('user/update-profile/', UpdateProfileView.as_view(), name='update-profile'),
]
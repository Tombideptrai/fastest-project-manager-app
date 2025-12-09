from django.shortcuts import render
from .serializers import UserSerializer, ProjectSerializer, TaskSerializer, ContributorSerializer, CommentSerializer, NotificationSerializer, ChangePasswordSerializer, UpdateProfileSerializer
from django.contrib.auth.models import User
from rest_framework import generics 
from rest_framework.permissions import IsAuthenticated, AllowAny
from .models import Project, Task, Contributor, Comment, Notification
from django.db.models import Q, Count
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied
from .permissions import IsProjectOwnerOrContributor
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.core.mail import send_mail
from django.conf import settings
from rest_framework import status

def get_user_role(user, project):
    if project.author == user:
        return 'owner'
    try:
        contributor = Contributor.objects.get(project=project, user=user)
        return contributor.role
    except Contributor.DoesNotExist:
        return None

class CreateListUserView(generics.ListCreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [AllowAny]

class CurrentUserView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

class ProjectCreateListView(generics.ListCreateAPIView):
    serializer_class = ProjectSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Project.objects.filter(
            Q(author=user) | Q(contributors_project__user=user)
        ).distinct()
    
    def perform_create(self, serializer):
        serializer.save()

class ProjectRetrieveUpdateDestroyView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ProjectSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Project.objects.filter(
            Q(author=user) | Q(contributors_project__user=user)
        ).distinct()

    def perform_destroy(self, instance):
        if instance.author != self.request.user:
            raise PermissionDenied("You must be the project owner to delete it.")
        instance.delete()

    def perform_update(self, serializer):
        if serializer.instance.author != self.request.user:
            raise PermissionDenied("You must be the project owner to modify it.")
        serializer.save()

class TaskCreateListView(generics.ListCreateAPIView):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        project_id = self.kwargs['project_id']
        user = self.request.user
        # Ensure user has access to the project before returning tasks
        return Task.objects.filter(
            project_id=project_id,
            parent__isnull=True
        ).filter(
            Q(project__author=user) | Q(project__contributors_project__user=user)
        ).distinct()
    
    def perform_create(self, serializer):
        project_id = self.kwargs['project_id']
        project = Project.objects.get(pk=project_id)
            
            # RULE: Only the Owner can add tasks
        if project.author != self.request.user:
            raise PermissionDenied("Only the project owner can add tasks.")
            
        serializer.save(project=project, author=self.request.user)

class TaskRetrieveUpdateDestroyView(generics.RetrieveUpdateDestroyAPIView):
    # ... (serializer_class, permission_classes, get_queryset remain the same) ...
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated, IsProjectOwnerOrContributor]

    def get_queryset(self):
        project_id = self.kwargs['project_id']
        return Task.objects.filter(project_id=project_id)
    
    def perform_update(self, serializer):
        project = serializer.instance.project
        task = serializer.instance
        user = self.request.user
        new_data = serializer.validated_data

        new_status = new_data.get('status')
        if new_status and new_status != task.status:
            is_assignee = task.assigned_to == user
            is_owner = project.author == user
            
            if not (is_assignee or is_owner):
                 raise PermissionDenied("Only the assigned contributor or project owner can change the task status.")

        new_priority = new_data.get('priority')
        if new_priority and new_priority != task.priority:
            if project.author != user:
                raise PermissionDenied("Only the project owner can change the priority.")

        if (
            (new_data.get('title') and new_data['title'] != task.title) or
            (new_data.get('due_date') and new_data['due_date'] != task.due_date)
        ):
             if project.author != user:
                 raise PermissionDenied("Only the project owner can edit task details.")

        serializer.save()

    def perform_destroy(self, instance):
        if instance.project.author != self.request.user:
            raise PermissionDenied("You do not have permission to delete this task.")
        instance.delete()

class ContributorListCreateView(generics.ListCreateAPIView):
    serializer_class = ContributorSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        project_id = self.kwargs['project_id']
        # Simplified permission check for viewing
        return Contributor.objects.filter(project_id=project_id)
    
    def perform_create(self, serializer):
        project_id = self.kwargs['project_id']
        project = Project.objects.get(pk=project_id)

        if project.author != self.request.user:
            raise PermissionDenied("You must be the project owner to add contributors.")

        contributor = serializer.save(project=project)
        # Ensure your model has this M2M field if you use it, 
        # or rely solely on the Contributor model.
        if hasattr(project, 'contributor'):
             project.contributor.add(contributor.user)

class ContributorRetrieveUpdateDestroyView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ContributorSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        project_id = self.kwargs['project_id']
        return Contributor.objects.filter(project_id=project_id)
    
    def perform_destroy(self, instance):
        # Only owner should remove contributors
        if instance.project.author != self.request.user:
             raise PermissionDenied("Only the owner can remove contributors.")
        instance.delete()

    def perform_update(self, serializer):
        if serializer.instance.project.author != self.request.user:
             raise PermissionDenied("Only the owner can edit roles.")
        serializer.save()

class CommentListCreateView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        task_id = self.kwargs['task_id']
        return Comment.objects.filter(task_id=task_id)

    def perform_create(self, serializer):
        task_id = self.kwargs['task_id']
        task = Task.objects.get(pk=task_id)
        serializer.save(author=self.request.user, task=task)

class RecentCommentsView(generics.ListAPIView):
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        user = self.request.user
        projects = Project.objects.filter(contributors_project__user=user)
        return Comment.objects.filter(
            task__project__in=projects
        ).order_by('-created_at')[:10]
    
class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user)

class MarkNotificationReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            noti = Notification.objects.get(pk=pk, recipient=request.user)
            noti.is_read = True
            noti.save()
            return Response({"status": "marked as read"})
        except Notification.DoesNotExist:
            return Response(status=404)
        
class DashboardStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        
        projects = Project.objects.filter(
            Q(author=user) | Q(contributors_project__user=user)
        ).distinct()
        
        my_tasks = Task.objects.filter(assigned_to=user)
        
        total_projects = projects.count()
        pending_tasks = my_tasks.exclude(status='completed').count()
        completed_tasks = my_tasks.filter(status='completed').count()

        project_progress_data = []
        for project in projects:
            all_tasks = project.project_task.count()
            if all_tasks > 0:
                done_tasks = project.project_task.filter(status='completed').count()
                percent = int((done_tasks / all_tasks) * 100)
            else:
                percent = 0
                done_tasks = 0 # Initialize if no tasks
            
            project_progress_data.append({
                "id": project.id,
                "title": project.title,
                "percent": percent,
                "total_tasks": all_tasks,
                "done_tasks": done_tasks
            })

        urgent_tasks = my_tasks.exclude(status='completed').order_by('due_date')[:5]
        urgent_tasks_data = TaskSerializer(urgent_tasks, many=True).data

        return Response({
            "stats": {
                "total_projects": total_projects,
                "pending_tasks": pending_tasks,
                "completed_tasks": completed_tasks
            },
            "project_progress": project_progress_data,
            "urgent_tasks": urgent_tasks_data
        })
    
class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({"error": "Email is required"}, status=400)
        
        users = User.objects.filter(email=email)

        if not users.exists():
            return Response({"message": "Password reset link sent to email."})

        for user in users:
            token = default_token_generator.make_token(user)
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            
            reset_link = f"http://localhost:5173/reset-password/{uid}/{token}"
            
            send_mail(
                subject="Password Reset Request",
                message=f"Click the link to reset your password for username '{user.username}': {reset_link}",
                from_email=settings.EMAIL_HOST_USER,
                recipient_list=[email],
                fail_silently=False,
            )
            
        return Response({"message": "Password reset link sent to email."})

class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, uidb64, token):
        password = request.data.get('password')
        
        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
            
            if default_token_generator.check_token(user, token):
                user.set_password(password)
                user.save()
                return Response({"message": "Password has been reset successfully."})
            else:
                return Response({"error": "Invalid or expired token"}, status=400)
                
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response({"error": "Invalid token"}, status=400)
        
class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            user = request.user
            user.set_password(serializer.validated_data['new_password'])
            user.save()
            return Response({"message": "Password updated successfully."}, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class UpdateProfileView(generics.UpdateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UpdateProfileSerializer

    def get_object(self):
        return self.request.user
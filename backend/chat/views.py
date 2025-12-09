from django.shortcuts import render
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from django.contrib.auth.models import User
from django.db.models import Q 
from .models import *
from .serializers import *
from .permissions import IsAuthorOrMember
from datetime import timedelta
from django.utils import timezone 

# Create your views here.
class CreateUserView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [AllowAny]

class CurrentUserView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

class ChannelListCreateView(generics.ListCreateAPIView):
    serializer_class = ChannelSerializer 
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Channel.objects.filter(
            Q(author=user) | Q(members=user)
        ).distinct()
    
    def perform_create(self, serializer):
        channel = serializer.save(author=self.request.user)
        
        channel.members.add(self.request.user)

        if channel.project:
            if hasattr(channel.project, 'owner') and channel.project.owner != self.request.user:
                channel.members.add(channel.project.owner)
            
            if hasattr(channel.project, 'contributors'):
                for contributor in channel.project.contributors.all():
                    channel.members.add(contributor.user)

class ChannelRetrieveUpdateDestroyView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ChannelSerializer
    permission_classes = [IsAuthenticated, IsAuthorOrMember]

    def get_queryset(self):
        user = self.request.user
        return Channel.objects.filter(
            Q(author=user) | Q(members=user)
        ).distinct()

class MessageListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return MessageCreateSerializer
        return MessageSerializer 
    
    def get_queryset(self):
        channel_id = self.request.query_params.get('channel_id')
        if channel_id:
            return Message.objects.filter(channel_id=channel_id).order_by('timestamp')
        return Message.objects.none() 
    
    def perform_create(self, serializer):
        channel = serializer.validated_data['channel']
        user = self.request.user 

        if user not in channel.members.all() and user != channel.author:
            raise PermissionDenied("You are not a member of this channel.")
        
        serializer.save(sender=user)

class MessageRetrieveUpdateDestroyView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = MessageSerializer 
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Message.objects.filter(sender=self.request.user)
    
    def perform_update(self, serializer):
        time_diff = timedelta(minutes=15)
        instance = serializer.instance

        if instance.timestamp + time_diff < timezone.now():
            raise PermissionDenied("You can only edit messages within 15 minutes of sending.")
        
        serializer.save()

    def perform_destroy(self, instance):
        time_diff = timedelta(minutes=15)

        if instance.timestamp + time_diff < timezone.now():
            raise PermissionDenied("You can only delete messages within 15 minutes of sending.")
        
        instance.delete()

class ChannelAddMemberView(generics.GenericAPIView):
    permission_classes = [IsAuthenticated]
    queryset = Channel.objects.all()

    def post(self, request, pk):
        channel = self.get_object()
        
        if request.user != channel.author and request.user not in channel.members.all():
             return Response({"detail": "You do not have permission to add members."}, status=403)

        username = request.data.get('username')
        if not username:
            return Response({"detail": "Username is required."}, status=400)

        try:
            user_to_add = User.objects.get(username=username)
            channel.members.add(user_to_add)
            return Response({
                "id": user_to_add.id,
                "username": user_to_add.username
            }, status=200)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=404)
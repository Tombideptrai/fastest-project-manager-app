from rest_framework import serializers 
from .models import *
from django.contrib.auth.models import User 

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'password']
        extra_kwargs = {'password': {'write_only': True}}

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        return user 
        
class UserListSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username']

class ChannelSerializer(serializers.ModelSerializer):
    members = UserListSerializer(many=True, read_only=True)
    author = UserListSerializer(read_only=True)
    
    # FIX: Use SerializerMethodField to safely get the project title
    project_title = serializers.SerializerMethodField()

    class Meta:
        model = Channel
        fields = ['id', 'name', 'description', 'author', 'members', 'timestamp', 'project', 'project_title']

    def get_project_title(self, obj):
        # Return the title if project exists, else None
        return obj.project.title if obj.project else None

class MessageSerializer(serializers.ModelSerializer):
    sender = UserListSerializer(read_only=True)

    class Meta:
        model = Message
        fields = ['id', 'channel', 'parent', 'sender', 'content', 'timestamp']

class MessageCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Message
        fields = ['channel', 'parent', 'sender', 'content', 'timestamp']
        read_only_fields = ['sender', 'timestamp']
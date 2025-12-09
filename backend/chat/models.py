from django.db import models
from django.contrib.auth.models import User 
from django.db.models import Prefetch

# Create your models here.
class ChannelManager(models.Manager):
    def get_queryset(self):
        return super().get_queryset().prefetch_related(
            Prefetch('members', queryset=User.objects.only('id', 'username'))
        )

class Channel(models.Model):
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    author = models.ForeignKey(User, null=True, on_delete=models.CASCADE, related_name='authored_channels')
    project = models.ForeignKey('api.Project', on_delete=models.CASCADE, null=True, blank=True, related_name='channels')
    members = models.ManyToManyField(User, related_name='channels')
    timestamp = models.DateTimeField(auto_now_add=True)
    objects = ChannelManager() 

    def __str__(self):
        members_count = self.members.count()
        return f'Channel: {self.name} | Members: {members_count}'

class Message(models.Model):
    channel = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name='messages')
    parent = models.ForeignKey('self', null=True, blank=True, on_delete=models.CASCADE, related_name='child_messages')
    sender = models.ForeignKey(User, null=True, on_delete=models.SET_NULL, related_name='sent_messages')
    content = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        sender_name = self.sender.username if self.sender else "Deleted User"
        return f'Message {self.id} in {self.channel.name} by {sender_name}'






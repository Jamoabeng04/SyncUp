from django.contrib import admin
from .models import *

# Register your models here.
admin.site.register(Community)
admin.site.register(CommunityMember)
admin.site.register(Post)
admin.site.register(Community_Task)
admin.site.register(CommunityChat)

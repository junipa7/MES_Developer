SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[Management] (
    [Management] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Name] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Routing] int NOT NULL,
    [Customer] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Memory] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [PCB] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Lens] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Battery] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [CPU] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Screen] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [LotSize] int NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_Management] PRIMARY KEY CLUSTERED ([Management] ASC)
);
GO

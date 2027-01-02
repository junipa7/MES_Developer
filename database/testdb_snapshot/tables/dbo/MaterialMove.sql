SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[MaterialMove] (
    [MoveID] int IDENTITY(1, 1) NOT NULL,
    [MoveTime] datetime NOT NULL,
    [Material] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Qty] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [WhereHouse] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Status] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [MoveHouse] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [MoveStatus] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_MaterialMove] PRIMARY KEY CLUSTERED ([MoveID] ASC)
);
GO
